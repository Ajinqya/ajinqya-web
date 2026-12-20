import AppKit
import AuthenticationServices
import CryptoKit
import Combine

// A session lives only in this app process. Local History.json is never read
// here. Signing in does not grant consent to store any future dictation.
@MainActor
final class AccountHistory: NSObject, ObservableObject, ASWebAuthenticationPresentationContextProviding {
    struct Config: Decodable, Sendable { let url, key: String }
    struct Session: Decodable {
        struct User: Decodable { let id: UUID; let email: String }
        let access_token, refresh_token: String
        let expires_at: Double
        let user: User
    }
    struct Row: Decodable, Identifiable {
        let id: UUID
        let transcript: String
        let created_at: String
        var date: Date? {
            let parser = ISO8601DateFormatter()
            parser.formatOptions.insert(.withFractionalSeconds)
            return parser.date(from: created_at) ?? ISO8601DateFormatter().date(from: created_at)
        }
        func entry() throws -> History.Entry {
            guard let date else { throw URLError(.cannotParseResponse) }
            return History.Entry(id: id, date: date, text: transcript)
        }
    }
    private static let callback = "com.ajinqya.workbench.voice://history"
    private let config: Config?
    private let send: (URLRequest) async throws -> (Data, URLResponse)
    private var auth: ASWebAuthenticationSession?
    private var session: Session?
    private var queue: Task<Void, Never>?
    private var generation = UUID()
    @Published private(set) var email: String?
    @Published private(set) var issue: String?
    @Published private(set) var rows = [History.Entry]()
    @Published private(set) var busy = false
    @Published private(set) var consent: UUID?
    var enabled: Bool {
        get { consent != nil }
        set { consent = newValue && session != nil ? UUID() : nil }
    }

    init(config: Config? = Tokens.shared.account,
         send: ((URLRequest) async throws -> (Data, URLResponse))? = nil) {
        self.config = config
        let client = URLSession(configuration: .ephemeral)
        self.send = send ?? { try await client.data(for: $0) }
        super.init()
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        NSApp.keyWindow ?? NSApp.mainWindow ?? NSWindow()
    }

    private static func base64(_ bytes: Data) -> String {
        bytes.base64EncodedString().replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }

    func signIn() {
        guard !busy, email == nil else { return }
        guard let config, var url = URLComponents(string: config.url + "/auth/v1/authorize") else {
            issue = "Add the public Supabase settings and rebuild to connect history"
            return
        }
        let verifier = Self.base64(Data((0..<32).map { _ in UInt8.random(in: 0...255) }))
        let challenge = Self.base64(Data(SHA256.hash(data: Data(verifier.utf8))))
        url.queryItems = [
            .init(name: "provider", value: "google"), .init(name: "redirect_to", value: Self.callback),
            .init(name: "code_challenge", value: challenge), .init(name: "code_challenge_method", value: "s256")
        ]
        guard let start = url.url else { return }
        issue = nil
        let id = generation
        busy = true
        auth = ASWebAuthenticationSession(url: start, callbackURLScheme: "com.ajinqya.workbench.voice") {
            [weak self] callback, _ in
            Task { @MainActor in
                guard let self, id == self.generation else { return }
                self.busy = false
                self.auth = nil
                guard let callback, callback.host == "history",
                      let code = URLComponents(url: callback, resolvingAgainstBaseURL: false)?
                        .queryItems?.first(where: { $0.name == "code" })?.value else {
                    self.issue = "Sign-in didn’t finish. Try again"
                    return
                }
                self.exchange(code: code, verifier: verifier)
            }
        }
        auth?.presentationContextProvider = self
        auth?.prefersEphemeralWebBrowserSession = true
        if auth?.start() != true {
            auth = nil
            busy = false
            issue = "Couldn’t open sign-in. Try again"
        }
    }

    func exchange(code: String, verifier: String) {
        enqueue { account in
            let session = try await account.token("pkce", ["auth_code": code, "code_verifier": verifier])
            account.session = session
            account.email = session.user.email
            try await account.load()
        }
    }

    func signOut() {
        generation = UUID()
        queue?.cancel()
        queue = nil
        auth?.cancel()
        auth = nil
        session = nil
        email = nil
        consent = nil
        rows = []
        issue = nil
        busy = false
    }

    // Serialise refreshes and writes. A late response must not enter a new session.
    private var latest = UUID()
    private func enqueue(_ work: @escaping @MainActor (AccountHistory) async throws -> Void) {
        let previous = queue
        let id = generation
        let ticket = UUID()
        latest = ticket
        busy = true
        queue = Task {
            await previous?.value
            guard id == generation, !Task.isCancelled else { return }
            do {
                try await work(self)
                if id == generation { issue = nil }
            } catch {
                guard id == generation else { return }
                issue = "Couldn’t update account history. Check the connection and sign in again if needed"
            }
            if latest == ticket { busy = false; queue = nil }
        }
    }

    private func request(_ endpoint: String, method: String = "GET", body: [String:String]? = nil,
                         token: String? = nil) async throws -> Data {
        guard let config, let url = URL(string: config.url + endpoint), url.scheme == "https" else {
            throw URLError(.badURL)
        }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
        request.httpMethod = method
        request.setValue(config.key, forHTTPHeaderField: "apikey")
        if let token { request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization") }
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            if endpoint == path { request.setValue("return=representation", forHTTPHeaderField: "Prefer") }
            request.httpBody = try JSONEncoder().encode(body)
        }
        let id = generation
        let (data, response) = try await send(request)
        guard id == generation, !Task.isCancelled else { throw CancellationError() }
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            throw URLError(.badServerResponse)
        }
        return data
    }

    private func token(_ grant: String, _ body: [String:String]) async throws -> Session {
        let data = try await request("/auth/v1/token?grant_type=" + grant, method: "POST", body: body)
        return try JSONDecoder().decode(Session.self, from: data)
    }

    private func access() async throws -> Session {
        guard let session else { throw URLError(.userAuthenticationRequired) }
        if session.expires_at > Date().timeIntervalSince1970 + 60 { return session }
        let next = try await token("refresh_token", ["refresh_token": session.refresh_token])
        guard next.user.id == session.user.id else { throw URLError(.userAuthenticationRequired) }
        self.session = next
        return next
    }

    private let path = "/rest/v1/voice_transcripts"
    private func load() async throws {
        let user = try await access()
        let query = "?select=id,transcript,created_at&order=created_at.desc,id.desc&user_id=eq." + user.user.id.uuidString
        var all = [History.Entry]()
        var seen = Set<UUID>()
        var cursor = ""
        while true {
            let data = try await request(path + query + "&limit=100" + cursor, token: user.access_token)
            let page = try JSONDecoder().decode([Row].self, from: data)
            guard let last = page.last else { break }
            for row in page {
                guard seen.insert(row.id).inserted else { throw URLError(.cannotParseResponse) }
                all.append(try row.entry())
            }
            // Keep the server's fractional seconds. A new dictation on another
            // device must not shift an offset or duplicate the boundary row.
            guard let stamp = last.created_at.addingPercentEncoding(withAllowedCharacters: .alphanumerics)
            else { throw URLError(.cannotParseResponse) }
            cursor = "&or=(created_at.lt.\(stamp),and(created_at.eq.\(stamp),id.lt.\(last.id.uuidString)))"
        }
        rows = all
    }

    func reload() { enqueue { try await $0.load() } }

    func save(_ text: String, consent: UUID) {
        guard self.consent == consent else { return }
        enqueue { account in
            let user = try await account.access()
            guard account.consent == consent else { return }
            let data = try await account.request(account.path, method: "POST",
                                                 body: ["transcript": text], token: user.access_token)
            guard let saved = try JSONDecoder().decode([Row].self, from: data).first else {
                throw URLError(.cannotParseResponse)
            }
            account.rows.insert(try saved.entry(), at: 0)
        }
    }

    func delete(_ id: UUID?) {
        enqueue { account in
            let user = try await account.access()
            var query = "?user_id=eq." + user.user.id.uuidString
            if let id { query += "&id=eq." + id.uuidString }
            _ = try await account.request(account.path + query, method: "DELETE", token: user.access_token)
            if let id { account.rows.removeAll { $0.id == id } }
            else { account.rows = [] }
        }
    }
}
