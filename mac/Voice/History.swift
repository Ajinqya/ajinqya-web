import Foundation
import Combine

@MainActor
final class History: ObservableObject {
    struct Entry: Identifiable, Codable {
        let id: UUID
        let date: Date
        let text: String
    }

    @Published private(set) var entries: [Entry] = []
    @Published private(set) var issue: String?
    private let file: URL
    private var loaded = false

    init(directory: URL = URL.applicationSupportDirectory.appending(path: "Workbench Voice")) {
        file = directory.appending(path: "History.json")
    }

    // Never overwrite a history we couldn't read.
    func load() {
        guard !loaded else { return }
        do {
            entries = try JSONDecoder().decode([Entry].self, from: Data(contentsOf: file))
            loaded = true
            issue = nil
        } catch CocoaError.fileReadNoSuchFile {
            loaded = true
            issue = nil
        } catch {
            issue = "Couldn’t read history. No entries were changed."
        }
    }

    @discardableResult
    func save(_ text: String) -> Bool {
        load()
        return write([Entry(id: UUID(), date: Date(), text: text)] + entries)
    }

    func delete(_ id: UUID) {
        _ = write(entries.filter { $0.id != id })
    }

    func clear() {
        _ = write([])
    }

    private func write(_ next: [Entry]) -> Bool {
        guard loaded else { return false }
        do {
            let manager = FileManager.default
            if next.isEmpty {
                try manager.removeItem(at: file)
            } else {
                try manager.createDirectory(at: file.deletingLastPathComponent(),
                                            withIntermediateDirectories: true,
                                            attributes: [.posixPermissions: 0o700])
                try JSONEncoder().encode(next).write(to: file, options: .atomic)
            }
            entries = next
            issue = nil
            return true
        } catch {
            issue = "Couldn’t update history. Check storage and permissions."
            return false
        }
    }
}
