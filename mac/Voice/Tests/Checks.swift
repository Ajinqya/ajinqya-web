import AppKit
import SwiftUI
import Carbon.HIToolbox

@main
struct Checks {
    @MainActor
    static func main() async throws {
        if ProcessInfo.processInfo.environment["VOICE_WINDOW_TEST"] == "1" {
            runWithAppKit()
        } else {
            try await runChecks()
        }
    }

    // Field editors need AppKit's event loop to receive key-window changes.
    @MainActor
    static func runWithAppKit() {
        let app = NSApplication.shared
        app.setActivationPolicy(.regular)
        Task { @MainActor in
            do { try await runChecks() }
            catch { print(error); exit(1) }
            exit(0)
        }
        app.run()
    }

    @MainActor
    static func runChecks() async throws {
        try checkHistory()
        try await checkAccountHistory()
        try await checkHistoryPages()
        let signal = StringSignal(rate: 48000)
        let pluck = (0..<24000).map { Float(sin(Double($0) * 2 * .pi * 110 / 48000)) }
        pluck.withUnsafeBufferPointer { signal.append($0, stride: 1) }
        let window = signal.snapshot()
        precondition(window.rate == 8000 && window.samples.count == 800)
        print("Passed: 100 ms tuner buffer")
        let meter = Clip(rate: 16000)
        for value: Float in [0, 0.01, 0.5, 0] {
            [Float](repeating: value, count: 640).withUnsafeBufferPointer { meter.append($0, stride: 1) }
        }
        let bars = Array(meter.levels.suffix(4))
        precondition(bars.count == 4 && bars[0] == 0 && bars[3] == 0 && bars[1] > 0 && bars[2] > bars[1])
        print("Passed: waveform silence, quiet and loud PCM")
        let captions = Captions()
        await captions.update("Old", start: -2)
        await captions.update("W", start: 0)
        await captions.update("Welcome", start: 0)
        await captions.update("Welcome home.", start: 0)
        await captions.update("Welcome home.", start: 0)
        await captions.finish()
        var displayed: [String] = []
        try await captions.play { displayed.append($0) }
        precondition(displayed == ["WELCOME", "HOME"])
        let us = Locale(identifier: "en_US")
        let india = Locale(identifier: "en-IN")
        let hindi = Locale(identifier: "hi_IN")
        precondition(LiveSpeech.preferredEnglish(in: [hindi, us, india]) == india)
        precondition(LiveSpeech.preferredEnglish(in: [hindi, us]) == us)
        precondition(LiveSpeech.preferredEnglish(in: [hindi]) == nil)
        precondition(LiveSpeech.preferredEnglish(in: []) == nil)
        let unsupported = Clip(rate: 44100)
        await LiveSpeech.listen(to: unsupported, language: "mr") { _ in fatalError("Unexpected preview") }
        print("Passed: local caption revisions, punctuation, English locale preference and fallback")
        let clip = Clip(rate: 16000)
        let empty = try? await clip.wav()
        precondition(empty == nil)
        let samples = [Float](repeating: 0.5, count: 32000)
        samples.withUnsafeBufferPointer { clip.append($0, stride: 2) }
        let data = try await clip.wav()
        var tail = [Int16](repeating: 0, count: 10)
        let copied = tail.withUnsafeMutableBufferPointer { clip.readPCM(from: 15997, into: $0) }
        precondition(copied == 3 && tail[2] == 16383 && tail[3] == 0)
        precondition(tail.withUnsafeMutableBufferPointer { clip.readPCM(from: 16000, into: $0) } == 0)
        precondition(data.count == 32044 && data.prefix(4) == Data("RIFF".utf8))
        precondition(data[44] == 255 && data[45] == 63)
        let short = Clip(rate: 48000)
        let input = [Float](repeating: 0.25, count: 48000)
        input.withUnsafeBufferPointer { short.append($0, stride: 1) }
        let playback = try await short.wav()
        let upload = try await short.wav(forUpload: true)
        precondition(playback.count == 96044 && abs(upload.count - 32044) < 100)
        precondition(upload[24] == 128 && upload[25] == 62)
        print("One second of audio: playback", playback.count, "upload", upload.count)
        let long = Clip(rate: 44100)
        let second = [Float](repeating: 0.1, count: 44100)
        for _ in 0...Clip.limitSeconds {
            second.withUnsafeBufferPointer { long.append($0, stride: 1) }
        }
        precondition(long.seconds == 600)
        let speech = try await long.wav()
        precondition(abs(speech.count - 19_200_044) < 3200 && speech[24] == 128 && speech[25] == 62)
        print("Passed: ten-minute 44.1 kHz capture converted to 16 kHz", speech.count)
        let tokens = Tokens.shared
        precondition(tokens.controls.map(\.height) == [24, 28, 32])
        precondition(tokens.dark["text-normal"] != tokens.light["text-normal"])
        for palette in [tokens.dark, tokens.light] {
            guard let ink = palette["text-normal"] else { fatalError("Missing waveform ink") }
            precondition(abs(ink[1] - ink[0]) < 0.01 && abs(ink[1] - ink[2]) < 0.01)
            precondition(tokens.drawings["check"]?["16"] != nil && tokens.drawings["x"]?["16"] != nil)
        }
        let script = Bundle.main.bundleURL.appending(path: "fake.mjs")
        let options = Options(model: "large", words: "Clueso", language: "en", cleanup: "smart")
        let output = try await options.send(data, node: tokens.node, script: script)
        precondition(output.text == "Mock transcript")
        print("Passed: in-memory WAV, recipe export, helper transport")
        let _ = NSApplication.shared
        let sampleDir = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: sampleDir) }
        var cues: [String] = []
        UserDefaults.standard.register(defaults: ["size": 0])
        var clipboard: [String] = []
        let voice = Voice(history: History(directory: sampleDir), writeClipboard: { text in
            clipboard.append(text)
            return true
        }) { sound in
            if let name = sound.name { cues.append(name) }
        }
        checkTrigger()
        try checkIndependentStop()
        checkInputs()
        checkRecovery(long)
        checkMicrophoneRequest()
        try await checkStatePreview(voice)
        try await checkReview(voice)
        precondition(clipboard.isEmpty && voice.history.entries.isEmpty)
        if ProcessInfo.processInfo.environment["VOICE_WINDOW_TEST"] == "1" {
            try checkShortcut()
            voice.recordingBegan()
            voice.cancel()
            voice.cancel()
            voice.recordingBegan()
            voice.stop()
            voice.reset()
            voice.playSound("Off")
            precondition(cues == ["Pop", "Bottle", "Pop", "Bottle"])
            print("Passed: start, cancel and stop cues with no double playback")
            checkCopy()
        }
        voice.state = .working
        voice.cancel()
        voice.deliver("Late reply", keep: true, insert: { _, _ in fatalError("Inserted after cancel") })
        precondition(clipboard.isEmpty && voice.history.entries.isEmpty)
        voice.state = .working
        voice.deliver("No access", keep: false, insert: nil)
        precondition(voice.state == .idle && clipboard == ["No access"] && voice.history.entries.isEmpty)
        voice.state = .working
        voice.deliver("Moved cursor", keep: false, insert: { _, _ in false })
        precondition(voice.state == .idle && clipboard.last == "Moved cursor")
        precondition(voice.deliveryNote == "Couldn't paste it here. Your text is copied. Press ⌘V to paste")
        var pasted: [String] = []
        voice.state = .working
        voice.deliver("Meet at 4 pm on Friday.", keep: true) { text, copied in
            precondition(copied && clipboard.last == text)
            pasted.append(text)
            return true
        }
        precondition(voice.state == .idle && pasted == ["Meet at 4 pm on Friday."])
        precondition(clipboard.count == 3 && clipboard.last == pasted.first)
        precondition(voice.history.entries.map(\.text) == ["Meet at 4 pm on Friday."])
        print("Passed: automatic copy and insert, clipboard fallback, cancellation and optional history")
        voice.shortcutAvailable = true
        checkLayout()
        try checkWidgetStyle()
        checkWidgetEdge(voice)
        if ProcessInfo.processInfo.environment["VOICE_WINDOW_TEST"] == "1" {
            try await checkShaders()
            try await checkPanel(voice)
        }
        let states: [Voice.State] = [.permission, .recording, .ready, .working, .failed]
        for scheme in [ColorScheme.dark, .light] {
            for state in states {
                voice.state = state
                voice.message = state == .failed ? "Groq limit reached. Retry later." : ""
                let size = PanelLayout.size(for: state, control: tokens.controls[voice.size].height,
                                            notice: !voice.message.isEmpty)
                let input = Clip(rate: 16000)
                if state == .recording {
                    for db in [-54, -46, -29, -21, -35, -42, -38, -20, -15, -11, -24, -39, -57, -58,
                               -50, -34, -26, -19, -32, -48, -38, -27, -11, -18, -26, -44, -52, -57] {
                        let signal = [Float](repeating: pow(10, Float(db) / 20), count: 640)
                        signal.withUnsafeBufferPointer { input.append($0, stride: 1) }
                    }
                }
                let view = VoicePanel(voice: voice) { input.levels }
                    .environment(\.colorScheme, scheme)
                    .frame(width: size.width, height: size.height)
                try render(view, "\(scheme)-\(state)", size)
                if state == .recording {
                    let silent = VoicePanel(voice: voice) { [] }
                        .environment(\.colorScheme, scheme)
                        .frame(width: size.width, height: size.height)
                    try render(silent, "\(scheme)-quiet", size)
                }
            }
            voice.reset()
            for page in Voice.Page.allCases {
                voice.page = page
                try render(Preferences(voice: voice).environment(\.colorScheme, scheme),
                           "\(scheme)-\(page)", Preferences.windowSize)
            }
            if ProcessInfo.processInfo.environment["VOICE_PREVIEWS"] != nil {
                let original = voice.widget
                defer { voice.widget = original }
                for preset in WidgetStyle.Preset.allCases {
                    voice.widget.apply(preset)
                    let size = PanelLayout.size(for: .recording, control: tokens.controls[voice.size].height)
                    let sample = VoicePanel(voice: voice, preview: .still, sampleWord: "VOICE") {
                        (0..<24).map { 0.5 + 0.4 * cos(Double($0) * 0.69) }
                    }
                    try render(sample.environment(\.colorScheme, scheme).frame(width: size.width, height: size.height),
                               "\(scheme)-\(preset.rawValue)", size)
                }
                try checkDisplays(voice, scheme: scheme)
                for section in WidgetEditor.Section.allCases {
                    let size = CGSize(width: 492, height: 364)
                    let editor = WidgetEditor(voice: voice, section: section).font(.workbench("sm"))
                        .frame(width: size.width, height: size.height)
                        .foregroundStyle(Tokens.color("text-normal", scheme))
                        .background(Tokens.color("bg-neutral", scheme))
                        .environment(\.colorScheme, scheme)
                    try render(editor, "\(scheme)-edit-\(section.rawValue)", size)
                }
            }
        }
        voice.cancel()
        precondition(voice.state == .idle && voice.pendingCopy == nil)
        print("Passed: light and dark panel rendering, discard")
    }

    @MainActor
    static func checkDisplays(_ voice: Voice, scheme: ColorScheme) throws {
        let original = voice.widget
        defer { voice.widget = original }
        let examples: [(WidgetStyle.Trace, WidgetStyle.Face, WidgetStyle.Words, String)] = [
            (.bars, .pixels, .overlay, "VOICE"), (.matrix, .dots, .solo, "ON"),
            (.ribbon, .workbench, .cutout, "STUDIO"), (.scope, .mono, .split, "SIGNAL"),
            (.steps, .mac, .overlay, "TRANSCRIPTION"), (.tips, .dots, .overlay, "WORKBENCH"),
            (.braid, .mono, .split, "SIGNAL"), (.comet, .dots, .solo, "RADIO"),
            (.contour, .pixels, .overlay, "DRAFT")
        ]
        for (trace, face, mode, word) in examples {
            var style = WidgetStyle()
            style.apply(trace == .steps || trace == .ribbon ? .ember : trace == .scope ? .tide : .ion)
            style.trace = trace
            style.display.words = mode
            style.display.lettering.face = face
            style.display.lettering.weight = face == .workbench ? .bold : .regular
            style.display.lettering.spacing = face == .mac ? 1 : 0
            style.display.timer.face = trace == .matrix ? .dots : .mono
            style.display.frame = .init(width: 136, height: 32, radius: 8, padding: 6, spacing: 6)
            style.display.lens.radius = 5
            style.display.lens.enabled = trace != .steps
            style.display.lens.shadow = 0.45
            if [.braid, .comet, .contour].contains(trace) {
                style.display.frame.insets = .init(top: 4, right: 5, bottom: 4, left: 7)
                style.display.frame.beforeDisplay = 6
                style.display.frame.afterDisplay = 4
                style.display.frame.buttonRadius = 4
                style.display.frame.outline = trace == .comet ? "bg-brand-strong" : "border-normal"
                style.display.lettering.offset.y = -1
                style.display.timer.offset.x = 1
                style.signal.columns = trace == .contour ? 40 : 26
                style.signal.flow = trace == .contour ? .mirror : .forward
                style.signal.fade = trace == .comet ? 0.94 : 0.12
                style.signal.rounding = 1
                style.thickness = trace == .comet ? 2.5 : 1
            }
            voice.widget = style
            let size = PanelLayout.size(for: .recording, control: Tokens.shared.controls[voice.size].height,
                                        display: style.display)
            for example in ["", word] {
                let sample = VoicePanel(voice: voice, preview: .still, sampleWord: example) {
                    (0..<24).map { 0.5 + 0.4 * cos(Double($0) * 0.69) }
                }
                let name = "\(scheme)-\(trace.rawValue)-" + (example.isEmpty ? "wave" : "word")
                try render(sample.environment(\.colorScheme, scheme).frame(width: size.width, height: size.height),
                           name, size)
            }
        }
    }

    @MainActor
    static func checkStatePreview(_ voice: Voice) async throws {
        let flow = PreviewFlow()
        let widget = voice.widget
        precondition(flow.step == .processing && !flow.playing && !flow.waiting)
        for sample in PreviewFlow.Sample.allCases {
            flow.sample = sample
            precondition(flow.draft == sample.cleaned && flow.draft.contains(sample.original))
            precondition(sample.proposal != flow.draft && sample.proposal.contains(sample.change))
            flow.draft = "Typed draft"
            flow.show(.recording)
            flow.show(.draft)
            precondition(flow.draft == "Typed draft")
        }
        flow.sample = .timing
        flow.askFirst = true
        flow.stop()
        precondition(flow.waiting && !flow.playing)
        flow.askFirst = false
        flow.delay = 0.01
        for (result, end) in [(PreviewFlow.Result.draft, PreviewFlow.Step.draft), (.insert, .delivered),
                              (.failure, .recovery)] {
            flow.result = result
            flow.stop()
            precondition(flow.step == .processing && flow.playing)
            for _ in 0..<100 where !flow.closing { try await Task.sleep(for: .milliseconds(5)) }
            precondition(flow.closing)
            precondition(flow.inserted == (result == .insert))
            flow.finishExit()
            precondition(flow.step == end && !flow.playing)
        }
        for issue in PreviewFlow.Issue.allCases {
            flow.issue = issue
            flow.show(.recovery)
            flow.recover()
            switch issue {
            case .focus: precondition(flow.step == .delivered)
            case .clipboard: precondition(flow.step == .draft && flow.copied)
            case .network, .limit: precondition(flow.step == .processing && !flow.waiting)
            default: precondition(flow.step == .recording)
            }
        }
        flow.issue = .network
        flow.stop()
        flow.show(.first)
        try await Task.sleep(for: .milliseconds(50))
        flow.finishExit()
        precondition(!flow.playing && !flow.closing && flow.step == .first)
        flow.replay()
        flow.freeze()
        precondition(!flow.playing && flow.step == .recording)

        flow.delay = 1.2
        flow.result = .draft
        for scheme in [ColorScheme.light, .dark] {
            for step in PreviewFlow.Step.allCases {
                flow.show(step)
                let size = StatePreview.size
                try render(StatePreview(voice: voice, flow: flow).environment(\.colorScheme, scheme)
                    .frame(width: size.width, height: size.height), "\(scheme)-preview-\(step)", size)
            }
        }
        precondition(voice.widget == widget && voice.state == .idle && voice.review.takes.isEmpty)
        print("Passed: simulated delivery, review, recovery, interruption and state previews in both themes")
    }

    @MainActor
    static func checkReview(_ voice: Voice) async throws {
        func tone(_ rate: Int, _ hz: Double, _ frames: Int, level: Double = 0.35) -> [Float] {
            (0..<(rate * frames / 25)).map { i in Float(level * sin(2 * .pi * hz * Double(i) / Double(rate))) }
        }
        for rate in [16000, 44100, 48000] {
            let sample = Clip(rate: rate)
            for part in [tone(rate, 0, 15), tone(rate, 123, 20), tone(rate, 0, 9),
                         tone(rate, 123, 20), tone(rate, 0, 10), tone(rate, 245, 15), tone(rate, 0, 15)] {
                part.withUnsafeBufferPointer { sample.append($0, stride: 1) }
            }
            let report = try await SpeechAnalysis.measure(sample)
            precondition(abs((report.medianPitch ?? 0) - 123) < 1)
            precondition(abs((report.frames[75].pitch ?? 0) - 245) < 1)
            precondition(report.gaps.count == 1 && abs(report.gaps[0].lowerBound - 2.56) < 0.001)
            precondition(abs(report.gaps[0].upperBound - 2.96) < 0.001)
            precondition(report.frames[40].pitch == nil)
        }
        let sample = Clip(rate: 16000)
        tone(16000, 0, 25).withUnsafeBufferPointer { sample.append($0, stride: 1) }
        let silence = try await SpeechAnalysis.measure(sample)
        precondition(silence.medianPitch == nil && silence.gaps.isEmpty)
        let empty = await LiveSpeech.review(sample, language: "mr")
        precondition(empty.isEmpty)
        for j in 0..<10 {
            for i in 0..<20 {
                tone(16000, 145 + 40 * sin(Double(i) / 6 + Double(j)), 1,
                     level: 0.25 + 0.2 * sin(Double(i))).withUnsafeBufferPointer { sample.append($0, stride: 1) }
            }
            if j.isMultiple(of: 3) { tone(16000, 0, 12).withUnsafeBufferPointer { sample.append($0, stride: 1) } }
        }
        let wav = try await sample.wav()
        let analysis = try await SpeechAnalysis.measure(sample)
        let take = SpeakingTake(wav: wav, analysis: analysis, phrases: [
            .init(start: 1, text: "I’d like to try this with a real design decision."),
            .init(start: 5, text: "Can someone explain why we moved the controls?")
        ])
        precondition(take.wordsPerMinute == 99)
        let oldLanguage = voice.language, oldAuto = voice.sendOnStop
        defer { voice.language = oldLanguage; voice.sendOnStop = oldAuto }
        voice.language = "mr"
        voice.sendOnStop = true
        for limit in [false, true] {
            precondition(voice.prepareRecording(reviewOnly: true))
            voice.finishClip(sample, atLimit: limit)
            for _ in 0..<500 where voice.state == .working { try await Task.sleep(for: .milliseconds(10)) }
            precondition(voice.state == .idle && voice.page == .review && !voice.forReview)
        }
        precondition(voice.review.takes.count == 2 && !voice.prepareRecording(reviewOnly: true))
        voice.closePreferences()
        precondition(voice.review.takes.isEmpty)
        precondition(voice.prepareRecording(reviewOnly: true))
        voice.finishClip(sample, atLimit: false)
        voice.cancel()
        await Task.yield()
        precondition(voice.review.takes.isEmpty && voice.state == .idle)
        voice.review.add(take, clip: sample, language: "en")
        voice.review.add(SpeakingTake(wav: wav, analysis: analysis, phrases: take.phrases),
                         clip: sample, language: "en")
        for scheme in [ColorScheme.light, .dark] {
            try render(Preferences(voice: voice).environment(\.colorScheme, scheme),
                       "\(scheme)-comparison", Preferences.windowSize)
        }
        voice.closePreferences()
        voice.page = .dictation
        print("Passed: speech pitch, silence, gaps, pace, two local takes, automatic upload bypass, close and cancel")
    }

    @MainActor
    static func render(_ view: some View, _ name: String, _ size: CGSize) throws {
        let renderer = ImageRenderer(content: view)
        guard let image = renderer.cgImage else { fatalError("Missing preview") }
        precondition(CGSize(width: image.width, height: image.height) == size)
        if let directory = ProcessInfo.processInfo.environment["VOICE_PREVIEWS"] {
            let url = URL(fileURLWithPath: directory).appending(path: name + ".png")
            // Render native controls and scroll views with AppKit when a display is available.
            if NSScreen.main != nil {
                let window = NSWindow(contentRect: CGRect(origin: .zero, size: size),
                                      styleMask: .borderless, backing: .buffered, defer: false)
                let host = NSHostingView(rootView: view)
                host.sizingOptions = []
                window.contentView = host
                window.layoutIfNeeded()
                guard let bitmap = host.bitmapImageRepForCachingDisplay(in: host.bounds) else {
                    fatalError("Missing AppKit preview")
                }
                host.cacheDisplay(in: host.bounds, to: bitmap)
                try bitmap.representation(using: .png, properties: [:])?.write(to: url)
            } else {
                try NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])?.write(to: url)
            }
        }
    }

    @MainActor
    static func checkHistoryPages() async throws {
        let owner = UUID(), first = UUID(), second = UUID()
        let ids = [first.uuidString, second.uuidString].sorted(by: >)
        let time = "2026-12-18T00:01:00.123456+00:00"
        var page = 0
        let account = AccountHistory(config: .init(url: "https://history.invalid", key: "test")) { request in
            let url = request.url!
            let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil, headerFields: nil)!
            if url.path == "/auth/v1/token" {
                let token = """
                {"access_token":"test","refresh_token":"test","expires_at":4102444800,"user":{"id":"\(owner)","email":"sample@example.invalid"}}
                """
                return (Data(token.utf8), response)
            }
            if page > 0 {
                let expected = "or=(created_at.lt.\(time),and(created_at.eq.\(time),id.lt.\(ids[page-1])))"
                precondition(url.query?.removingPercentEncoding?.contains(expected) == true)
            }
            let data = page < 2 ? [["id": ids[page], "transcript": "Sample", "created_at": time]] : []
            page += 1
            return (try JSONEncoder().encode(data), response)
        }
        account.exchange(code: "sample", verifier: "sample")
        for _ in 0..<100 where account.busy { try await Task.sleep(for: .milliseconds(5)) }
        precondition(page == 3 && account.rows.map { $0.id.uuidString } == ids)
        print("Passed: account history cursor with tied timestamps and short pages")
    }

    @MainActor
    static func checkAccountHistory() async throws {
        let owner = UUID().uuidString
        let entry = UUID()
        var stored = false, requests = 0, refreshes = 0
        let account = AccountHistory(config: .init(url: "https://history.invalid", key: "test")) { request in
            requests += 1
            let url = request.url!
            let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil, headerFields: nil)!
            precondition(request.value(forHTTPHeaderField: "apikey") == "test")
            if url.path == "/auth/v1/token" {
                let refresh = url.query == "grant_type=refresh_token"
                if refresh { refreshes += 1 }
                let token = """
                {"access_token":"token","refresh_token":"refresh","expires_at":\(refresh ? 4102444800 : 0),"user":{"id":"\(owner)","email":"test@example.invalid"}}
                """
                return (Data(token.utf8), response)
            }
            precondition(url.path == "/rest/v1/voice_transcripts")
            precondition(request.value(forHTTPHeaderField: "Authorization") == "Bearer token")
            if request.httpMethod == "POST" {
                precondition(request.value(forHTTPHeaderField: "Prefer") == "return=representation")
                let body = try JSONDecoder().decode([String:String].self, from: request.httpBody!)
                precondition(body == ["transcript":"Future dictation"])
                stored = true
            } else {
                precondition(url.query?.contains("user_id=eq." + owner) == true)
                if request.httpMethod == "DELETE" {
                    precondition(url.query?.contains("id=eq." + entry.uuidString) == true)
                    stored = false
                }
            }
            let data = """
            [{"id":"\(entry.uuidString)","transcript":"Future dictation","created_at":"2026-12-18T00:01:00.123456+00:00"}]
            """
            return (Data((stored ? data : "[]").utf8), response)
        }
        func finish() async throws {
            for _ in 0..<50 where account.busy { try await Task.sleep(for: .milliseconds(5)) }
            precondition(!account.busy && account.issue == nil)
        }
        account.exchange(code: "sample", verifier: "sample")
        try await finish()
        precondition(!account.enabled && account.rows.isEmpty && refreshes == 1)
        account.enabled = true
        let old = account.consent!
        account.save("Cancelled", consent: old)
        account.enabled = false
        try await finish()
        precondition(!stored)
        account.enabled = true
        account.save("Future dictation", consent: account.consent!)
        try await finish()
        precondition(account.rows.first?.id == entry)
        account.delete(entry)
        try await finish()
        precondition(account.rows.isEmpty && !stored)
        let total = requests
        account.reload()
        account.signOut()
        account.save("Stale session", consent: old)
        try await Task.sleep(for: .milliseconds(30))
        precondition(account.email == nil && !account.enabled && account.rows.isEmpty && total == requests)
        print("Passed: account opt-in, token refresh, text-only insert, scoped delete and sign-out")
    }

    @MainActor
    static func checkHistory() throws {
        let directory = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let history = History(directory: directory)
        history.load()
        precondition(history.entries.isEmpty)
        precondition(history.save("First") && history.save("Second"))
        let restored = History(directory: directory)
        restored.load()
        precondition(restored.entries.map(\.text) == ["Second", "First"])
        restored.delete(restored.entries[0].id)
        precondition(restored.entries.map(\.text) == ["First"])
        restored.clear()
        let file = directory.appending(path: "History.json")
        precondition(!FileManager.default.fileExists(atPath: file.path))
        try Data("invalid".utf8).write(to: file)
        let broken = History(directory: directory)
        precondition(!broken.save("Third") && broken.issue != nil)
        let original = try Data(contentsOf: file)
        precondition(original == Data("invalid".utf8))
        print("Passed: local history, restore, delete, clear and corrupt-file protection")
    }

    static func checkTrigger() {
        var taps = OptionTaps()
        func tap(_ time: Double, duration: Double = 0.08, activity: UInt32 = 1) -> Bool {
            precondition(!taps.handle(pressed: true, time: time, activity: activity))
            return taps.handle(pressed: false, time: time + duration, activity: activity)
        }
        precondition(!tap(0) && tap(0.2))
        precondition(!tap(1) && !tap(2))
        precondition(!tap(2.2, activity: 2))
        precondition(!tap(3, duration: 0.45) && !tap(3.5))
        var handsFree = Trigger()
        precondition(handsFree.handle(.doubleOption, state: .idle) == nil)
        precondition(handsFree.handle(.doubleOption, state: .idle, doubleOption: true) == .start)
        for _ in 0..<2 {
            precondition(handsFree.handle(.modifierDown, state: .recording, doubleOption: true) == nil)
            precondition(handsFree.handle(.modifierUp, state: .recording, doubleOption: true) == nil)
        }
        precondition(handsFree.handle(.doubleOption, state: .recording, doubleOption: true) == .stop)
        precondition(handsFree.handle(.modifierDown, state: .idle, doubleOption: true) == nil)
        precondition(handsFree.handle(.holdElapsed, state: .idle, doubleOption: true) == .start)
        precondition(handsFree.handle(.modifierUp, state: .recording, doubleOption: true) == .stop)
        print("Passed: double Option, hold, slow taps and intervening input")
        var key = Trigger()
        // The Control press preceding Space must not end a hands-free session.
        precondition(key.handle(.modifierDown, state: .idle) == nil)
        precondition(key.handle(.shortcut(true), state: .idle) == .start)
        precondition(key.handle(.shortcut(true), state: .recording) == nil)
        precondition(key.handle(.shortcut(false), state: .recording) == nil)
        precondition(key.handle(.holdElapsed, state: .recording) == nil)
        precondition(key.handle(.interrupted, state: .recording) == nil)
        precondition(key.handle(.modifierUp, state: .recording) == nil)
        precondition(key.handle(.modifierDown, state: .recording) == nil)
        precondition(key.handle(.modifierUp, state: .recording) == .stop)

        // Short taps, other chords, Control-click and abandoned holds.
        for state: Voice.State in [.idle, .recording, .permission, .ready, .working, .failed] {
            precondition(key.handle(.modifierDown, state: state) == nil)
            precondition(key.handle(.interrupted, state: state) == nil)
            precondition(key.handle(.holdElapsed, state: state) == nil)
            precondition(key.handle(.modifierUp, state: state) == nil)
        }
        precondition(key.handle(.modifierDown, state: .idle) == nil)
        precondition(key.handle(.modifierUp, state: .idle) == nil)
        precondition(key.handle(.holdElapsed, state: .idle) == nil)
        for state: Voice.State in [.ready, .working, .failed] {
            precondition(key.handle(.shortcut(true), state: state) == nil)
            precondition(key.handle(.shortcut(false), state: state) == nil)
            precondition(key.handle(.escape, state: state) == .cancel)
        }

        // A slow chord promotes the hold without restarting the microphone.
        precondition(key.handle(.modifierDown, state: .idle) == nil)
        precondition(key.handle(.holdElapsed, state: .idle) == .start)
        precondition(key.handle(.shortcut(true), state: .recording) == nil)
        precondition(key.handle(.modifierUp, state: .recording) == nil)
        precondition(key.handle(.shortcut(false), state: .recording) == nil)
        precondition(key.handle(.escape, state: .recording) == .cancel)
        for end in [Trigger.Input.modifierUp, .escape, .interrupted] {
            precondition(key.handle(.modifierDown, state: .idle) == nil)
            precondition(key.handle(.holdElapsed, state: .idle) == .start)
            let command = key.handle(end, state: .recording)
            if case .modifierUp = end { precondition(command == .stop) }
            else { precondition(command == .cancel) }
            precondition(key.handle(.modifierUp, state: .idle) == nil)
        }
        print("Passed: hands-free, Control hold, slow chord, repeats, other combinations and Escape")
    }

    static func checkIndependentStop() throws {
        let key = Shortcut.standard
        precondition(StopGesture.chord(key).conflicts(with: key))
        precondition(StopGesture.doubleOption.conflicts(with: nil))
        for stop in [StopGesture.same, .chord(key), .tap(.option), .tap(.control), .doubleOption] {
            let decoded = try JSONDecoder().decode(StopGesture.self, from: JSONEncoder().encode(stop))
            precondition(decoded == stop)
            for passive in [true, false] where !(passive && stop == .doubleOption) {
                let start: Trigger.Input = passive ? .doubleOption : .shortcut(true)
                let end: Trigger.Input = stop == .same ? start : stop == .doubleOption ? .doubleOption : .stopKey
                for state: Voice.State in [.idle, .permission, .recording, .ready, .working, .failed] {
                    var trigger = Trigger()
                    let beginning = trigger.handle(start, state: state, doubleOption: passive, stop: stop)
                    let expected: Trigger.Command? = state == .recording ? .stop : state == .permission ? .cancel : nil
                    precondition(beginning == (state == .idle ? .start : stop == .same ? expected : nil))
                    trigger = Trigger()
                    let ending = trigger.handle(end, state: state, doubleOption: passive, stop: stop)
                    precondition(ending == (state == .idle && stop == .same ? .start : expected))
                }
                var hold = Trigger()
                precondition(hold.handle(.modifierDown, state: .idle, doubleOption: passive, stop: stop) == nil)
                precondition(hold.handle(.holdElapsed, state: .idle, doubleOption: passive, stop: stop) == .start)
                precondition(hold.handle(.modifierUp, state: .recording, doubleOption: passive, stop: stop) == .stop)
            }
        }
        print("Passed: independent start, stop, hold release and cancellation across six states")
    }

    @MainActor
    static func checkInputs() {
        let mac = Microphone(id: "mac", name: "MacBook", builtIn: true)
        let phone = Microphone(id: "phone", name: "Phone", builtIn: false)
        let usb = Microphone(id: "usb", name: "USB", builtIn: false)
        let all = [mac, phone, usb]
        var cases = 0
        for mask in 0..<8 {
            let available = all.enumerated().compactMap { mask & (1 << $0.offset) == 0 ? nil : $0.element }
            for closed in [false, true] {
                let usable = available.filter { !closed || !$0.builtIn }
                for system in [nil, "mac", "phone", "usb"] {
                    for first in ["", "mac", "phone", "usb"] {
                        for second in ["", "mac", "phone", "usb"] {
                            let route = Microphone.route(available, primary: first, backup: second,
                                                         system: system, closed: closed)
                            let primary = usable.first { $0.id == (first.isEmpty ? system : first) }
                            let spare = usable.first { $0.id == second && $0 != primary }
                            precondition(route == [primary, spare].compactMap { $0 })
                            cases += 1
                        }
                    }
                }
            }
        }
        let voice = Voice(writeClipboard: { _ in fatalError("Unexpected clipboard write") }, play: { _ in })
        let previous = (voice.sendOnStop, voice.liveWords)
        defer { (voice.sendOnStop, voice.liveWords) = previous; voice.cancel() }
        voice.sendOnStop = true
        voice.liveWords = false
        var attempts: [Recorder] = []
        var shown: [Voice.State] = []
        let show: (Voice) -> Void = { shown.append($0.state) }
        voice.state = .permission
        voice.connect([mac, phone], showPanel: show) { attempts.append($0) }
        precondition(attempts.count == 1 && voice.activeMic == mac.name)
        precondition(voice.message.isEmpty && shown.isEmpty)
        attempts[0].simulate(.unavailable)
        precondition(attempts.count == 2 && voice.activeMic == phone.name)
        precondition(voice.message.isEmpty && shown.isEmpty)
        attempts[0].simulate(.live)
        precondition(voice.state == .permission)
        voice.cancel()
        attempts[1].simulate(.live)
        precondition(voice.state == .idle && voice.activeMic == nil && shown.isEmpty)
        voice.state = .permission
        voice.connect([phone, usb], showPanel: show) { attempts.append($0) }
        let take = attempts[2]
        let pcm = [Float](repeating: 0.1, count: 14400)
        pcm.withUnsafeBufferPointer { take.clip.append($0, stride: 1) }
        take.simulate(.live)
        precondition(voice.state == .recording && shown == [.recording] && voice.message.isEmpty)
        take.simulate(.lost)
        pcm.withUnsafeBufferPointer { take.clip.append($0, stride: 1) }
        precondition(take.clip.seconds == 0.3 && attempts.count == 3)
        precondition(voice.state == .ready && !voice.message.isEmpty && voice.activeMic == nil)
        voice.cancel()
        voice.state = .permission
        voice.connect([], showPanel: show)
        precondition(voice.inputIssue && !voice.message.isEmpty && shown == [.recording, .idle])
        print("Passed: \(cases) input routes, startup failover, late callbacks, retained partial take without upload")
    }

    @MainActor
    static func checkRecovery(_ full: Clip) {
        var copies = [String]()
        var writable = false
        let voice = Voice(writeClipboard: { text in
            copies.append(text)
            return writable
        }, play: { _ in })
        let old = voice.sendOnStop
        defer { voice.sendOnStop = old }
        voice.sendOnStop = true
        voice.finishClip(full, atLimit: false)
        precondition(voice.state == .ready && voice.message.contains("10 minutes"))
        voice.cancel()
        voice.state = .working
        voice.deliver("   ", keep: false)
        precondition(copies.isEmpty)
        voice.deliver("First", keep: false)
        voice.cancel()
        precondition(!voice.prepareRecording(reviewOnly: false))
        precondition(!voice.prepareRecording(reviewOnly: true))
        voice.retryCopy()
        precondition(voice.pendingCopy == "First" && !voice.deliveryNote.isEmpty)
        writable = true
        voice.retryCopy()
        voice.retryCopy()
        precondition(copies == ["First", "First", "First"] && voice.pendingCopy == nil)
        writable = false
        voice.state = .working
        voice.deliver("Second", keep: false)
        voice.discardCopy()
        voice.retryCopy()
        precondition(voice.pendingCopy == nil && voice.deliveryNote.isEmpty && copies.count == 4)
        print("Passed: full buffer before timer, empty output, clipboard retry and discard")
    }

    @MainActor
    static func checkMicrophoneRequest() {
        let voice = Voice()
        voice.state = .permission
        voice.finishMicrophoneRequest(granted: true) { voice.state = .recording }
        precondition(voice.state == .recording && voice.message.isEmpty)
        voice.state = .permission
        voice.finishMicrophoneRequest(granted: false) { fatalError("Started after denial") }
        precondition(voice.state == .idle && !voice.message.isEmpty)
        voice.state = .permission
        voice.cancel()
        voice.finishMicrophoneRequest(granted: true) { fatalError("Started after cancellation") }
        precondition(voice.state == .idle && voice.message.isEmpty)

        var key = Trigger()
        precondition(key.handle(.modifierDown, state: .idle) == nil)
        precondition(key.handle(.shortcut(true), state: .idle) == .start)
        precondition(key.handle(.shortcut(false), state: .permission) == nil)
        precondition(key.handle(.modifierUp, state: .permission) == nil)
        precondition(key.handle(.modifierDown, state: .permission) == nil)
        precondition(key.handle(.modifierUp, state: .permission) == .cancel)
        for end in [Trigger.Input.modifierUp, .interrupted, .escape] {
            var hold = Trigger()
            precondition(hold.handle(.modifierDown, state: .idle) == nil)
            precondition(hold.handle(.holdElapsed, state: .idle) == .start)
            precondition(hold.handle(end, state: .permission) == .cancel)
        }
        print("Passed: first grant continues dictation, denial and cancellation never start it")
    }

    @MainActor
    static func checkCopy() {
        let field = AXUIElementCreateApplication(getpid())
        func target(_ start: Int, _ length: Int) -> Destination {
            Destination(pid: getpid(), field: field, selection: CFRange(location: start, length: length))
        }
        let caret = target(3, 0)
        let selected = target(3, 5)
        precondition(caret.matches(target(3, 0)) && !caret.matches(target(4, 0)))
        precondition(selected.matches(target(3, 5)) && !selected.matches(nil))
        precondition(!caret.matches(selected) && !selected.matches(caret))
        precondition(!selected.matches(target(4, 5)) && !selected.matches(target(3, 4)))
        precondition(!selected.matches(Destination(pid: getpid(), field: AXUIElementCreateSystemWide(),
                                                   selection: selected.selection)))
        precondition(!selected.matches(Destination(pid: getpid() + 1, field: field, selection: selected.selection)))
        let opaque = Destination(pid: getpid(), field: field, selection: nil)
        precondition(opaque.matches(opaque) && opaque.matches(caret) && !caret.matches(opaque))
        precondition(!opaque.matches(Destination(pid: getpid() + 1, field: field, selection: nil)))
        precondition(!opaque.matches(Destination(pid: getpid(), field: AXUIElementCreateSystemWide(), selection: nil)))
        for role in ["AXTextField", "AXTextArea", "AXWebArea", "AXGroup", "AXScrollArea", "AXWindow"] {
            precondition(Destination.acceptsFocus(role: role, editable: false, secure: false, selections: 0))
            precondition(!Destination.acceptsFocus(role: role, editable: true, secure: true, selections: 1))
            precondition(!Destination.acceptsFocus(role: role, editable: true, secure: false, selections: 2))
        }
        precondition(!Destination.acceptsFocus(role: "AXButton", editable: false, secure: false, selections: 0))
        precondition(Destination.acceptsFocus(role: "AXCustom", editable: true, secure: false, selections: 1))
        for id in ["com.apple.Terminal", "com.googlecode.iterm2", "com.mitchellh.ghostty"] {
            precondition(Destination.canPaste("Explain this function", into: id))
            for control in ["\n", "\r", "\t", "\u{1B}"] {
                precondition(!Destination.canPaste("echo" + control + "hello", into: id))
            }
        }
        precondition(Destination.canPaste("One\nTwo", into: "com.raycast.agents"))
        guard let pair = Destination.pasteEvents() else { fatalError("Couldn't create paste events") }
        precondition(pair.down.type == .keyDown && pair.up.type == .keyUp)
        for event in [pair.down, pair.up] {
            precondition(event.flags == .maskCommand)
            precondition(event.getIntegerValueField(.keyboardEventKeycode) == kVK_ANSI_V)
        }
        print("Passed: paste key pair and guards for app, field, cursor and selection")
        let board = NSPasteboard.withUniqueName()
        defer { board.releaseGlobally() }
        var writable = true
        let voice = Voice(writeClipboard: { writable && Voice.copy($0, to: board) })
        board.setString("Existing", forType: .string)
        voice.state = .working
        voice.deliver("A transcript", keep: false, insert: nil)
        precondition(board.string(forType: .string) == "A transcript" && voice.state == .idle)
        writable = false
        voice.state = .working
        voice.deliver("Try again", keep: false) { _, copied in
            precondition(!copied)
            return false
        }
        precondition(voice.pendingCopy == "Try again" && voice.state == .idle)
        writable = true
        voice.retryCopy()
        precondition(board.string(forType: .string) == "Try again" && voice.pendingCopy == nil)
        print("Passed: private pasteboard delivery and retry")
    }

    @MainActor
    static func checkShortcut() throws {
        func event(_ flags: NSEvent.ModifierFlags) -> NSEvent {
            NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: flags,
                timestamp: 0, windowNumber: 0, context: nil, characters: " ",
                charactersIgnoringModifiers: " ", isARepeat: false, keyCode: UInt16(kVK_Space))!
        }
        precondition(Shortcut.capture(event([])) == nil)
        precondition(Shortcut.capture(event(.shift)) == nil)
        precondition(Shortcut.capture(event(.command)) == nil)
        precondition(Shortcut.capture(event(.control)) == .standard)
        let saved = try JSONEncoder().encode(Shortcut.standard)
        let restored = try JSONDecoder().decode(Shortcut.self, from: saved)
        precondition(restored == .standard)
        let hotkeys = Shortcuts()
        defer { hotkeys.uninstall() }
        hotkeys.holdKey = .control
        var doubleTaps = 0
        var modifierEdges: [Bool] = []
        hotkeys.action = { input in
            switch input {
            case .modifierDown: modifierEdges.append(true)
            case .modifierUp: modifierEdges.append(false)
            case .doubleOption: doubleTaps += 1
            default: break
            }
        }
        hotkeys.observeModifier()
        // Deliver only to this test app, never to the user's foreground field.
        func press(_ code: Int, _ flag: CGEventFlags) {
            for down in [true, false] {
                let event = CGEvent(keyboardEventSource: nil, virtualKey: CGKeyCode(code), keyDown: down)!
                event.type = .flagsChanged
                event.flags = down ? flag : []
                NSApp.sendEvent(NSEvent(cgEvent: event)!)
            }
        }
        press(kVK_Control, .maskControl)
        precondition(modifierEdges == [true, false])
        hotkeys.holdKey = .option
        modifierEdges.removeAll()
        press(kVK_RightOption, .maskAlternate)
        precondition(modifierEdges == [true, false])
        press(kVK_RightOption, .maskAlternate)
        precondition(doubleTaps == 1)
        hotkeys.holdKey = .off
        modifierEdges.removeAll()
        press(kVK_Control, .maskControl)
        press(kVK_Option, .maskAlternate)
        precondition(modifierEdges.isEmpty)
        // A running copy of Voice can already own the default combination.
        print("Control + Space available:", hotkeys.install(.standard))
        hotkeys.allowEscape(true)
        hotkeys.allowEscape(false)
        let a = Shortcut(code: UInt32(kVK_ANSI_8), modifiers: UInt32(controlKey | optionKey | shiftKey | cmdKey),
                         label: "⌃⌥⇧⌘8")
        let b = Shortcut(code: UInt32(kVK_ANSI_9), modifiers: a.modifiers, label: "⌃⌥⇧⌘9")
        precondition(hotkeys.replace(with: a))
        precondition(hotkeys.replace(with: b))
        precondition(!hotkeys.checkStop(.chord(b)))
        precondition(hotkeys.checkStop(.chord(a)))
        precondition(hotkeys.armStop(.chord(a)))
        precondition(hotkeys.armStop(nil))
        var stopTaps = 0
        hotkeys.action = { if case .stopKey = $0 { stopTaps += 1 } }
        precondition(hotkeys.armStop(.tap(.control)))
        press(kVK_Option, .maskAlternate)
        press(kVK_Control, .maskControl)
        precondition(hotkeys.armStop(nil))
        press(kVK_Control, .maskControl)
        precondition(stopTaps == 1)
        let other = Shortcuts()
        defer { other.uninstall() }
        precondition(other.install(a))
        precondition(!hotkeys.replace(with: a))
        precondition(!other.replace(with: b))
        precondition(hotkeys.replace(with: nil))
        precondition(other.replace(with: b))
        precondition(Set(Voice.sounds).count == 15)
        for name in Voice.sounds where name != "Off" {
            precondition(NSSound(named: name) != nil)
        }
        print("Passed: shortcut validation, registration, rebinding and sound loading")
    }

    // Equal loudness with a different pitch must change the actual pixels,
    // not just the animation clock. Exercise the same path used during capture.
    static func checkShaders() async throws {
        func tone(_ hz: Double, rate: Int = 48000) -> Clip {
            let clip = Clip(rate: rate)
            let samples = (0..<(rate / 25)).map { Float(0.3 * sin(Double($0) * 2 * .pi * hz / Double(rate))) }
            samples.withUnsafeBufferPointer { clip.append($0, stride: 1) }
            return clip
        }
        for rate in [16000, 44100, 48000, 96000] {
            precondition(SpeechAnalysis.recentPitch(tone(0, rate: rate)) == nil)
            for hz in [110.0, 220, 330] {
                let detected = SpeechAnalysis.recentPitch(tone(hz, rate: rate)) ?? 0
                precondition(abs(detected - hz) < 3, "Pitch at \(rate): \(detected)")
            }
        }
        let low = tone(110), high = tone(330)
        var shapes = Set<Data>()
        for trace in WidgetStyle.Trace.allCases where trace.isShader {
            var levels = SIMD32<Double>(repeating: 0.75)
            levels[24] = 1
            levels[25] = 0
            var frame = ShaderFrame(trace: trace, levels: levels, cycles: 2, thickness: 1, width: 192, height: 44)
            func pixels(_ frame: ShaderFrame, _ clip: Clip) async -> Data {
                guard let image = await SignalRenderer.shared.image(frame, clip: clip),
                      let data = image.dataProvider?.data else { fatalError("No Metal mask for \(trace)") }
                precondition(image.width == frame.width && image.height == frame.height)
                return data as Data
            }
            let bass = await pixels(frame, low)
            let treble = await pixels(frame, high)
            precondition(bass != treble && shapes.insert(bass).inserted)
            frame.pitchResponse = 0
            let fixed = await pixels(frame, low)
            let other = await pixels(frame, high)
            precondition(fixed == other)
            var resting = SIMD32<Double>.zero
            resting[24] = 1
            let silent = ShaderFrame(trace: trace, levels: resting, cycles: 2, thickness: 1, width: 192, height: 44)
            let rest = await pixels(silent, low)
            precondition(rest.reduce(0) { $0 + Int($1) } < bass.reduce(0) { $0 + Int($1) })
            resting[24] = -1
            let later = ShaderFrame(trace: trace, levels: resting, cycles: 2, thickness: 1, width: 192, height: 44)
            let paused = await pixels(later, high)
            precondition(paused == rest)
        }
        precondition(shapes.count == 3)
        print("Passed: Metal masks, silence, pitch response and equal-level modulation at four sample rates")
    }

    @MainActor
    static func checkWidgetEdge(_ voice: Voice) {
        let original = voice.widget
        defer { voice.reset(); voice.widget = original }
        voice.widget = WidgetStyle()
        voice.widget.display.frame.ink = .solid
        let red = WidgetStyle.Pigment(lightness: 0.7, chroma: 0.17, hue: 25)
        voice.widget.display.frame.lightBorder = red
        voice.widget.display.frame.darkBorder = red
        for scheme in [ColorScheme.light, .dark] {
            for state: Voice.State in [.recording, .working, .ready, .failed, .permission] {
                voice.state = state
                let size = PanelLayout.size(for: state, control: Tokens.shared.controls[voice.size].height)
                for width in [0.0, 1.0] {
                    voice.widget.border = width
                    let renderer = ImageRenderer(content: VoicePanel(voice: voice)
                        .environment(\.colorScheme, scheme).frame(width: size.width, height: size.height))
                    renderer.scale = 2
                    guard let image = renderer.cgImage else { fatalError("Missing widget") }
                    let bitmap = NSBitmapImageRep(cgImage: image)
                    let x = image.width / 2
                    guard let edge = bitmap.colorAt(x: x, y: 0)?.usingColorSpace(.sRGB),
                          let fill = bitmap.colorAt(x: x, y: 5)?.usingColorSpace(.sRGB)
                    else { fatalError("Missing widget pixels") }
                    precondition(edge.alphaComponent == 1)
                    if width == 0 {
                        precondition(edge == fill, "Unexpected outline in \(state), \(scheme)")
                    } else {
                        precondition(edge.redComponent > edge.greenComponent + 0.2, "Missing red outline in \(state)")
                    }
                }
            }
        }
        print("Passed: zero and custom widget outlines in five states and both themes")
    }

    @MainActor static func checkWidgetStyle() throws {
        let tokens = Tokens.shared
        let roles = tokens.slider.roles
        for role in tokens.strokeRoles + [roles.rail, roles.fill, roles.handle, "ring-focus"] {
            precondition(tokens.dark[role] != nil && tokens.light[role] != nil)
        }
        precondition(tokens.strokeRoles.contains("border-normal"))
        precondition(WorkbenchSlider.snap(-12, in: -8...8, step: 1) == -8)
        precondition(WorkbenchSlider.snap(-1.1, in: -8...8, step: 1) == -1)
        precondition(WorkbenchSlider.snap(0.37, in: 0.25...3, step: 0.25) == 0.25)
        precondition(WorkbenchSlider.snap(16, in: 0...12, step: 0.5) == 12)
        let suite = "VoiceWidgetTests." + UUID().uuidString
        guard let defaults = UserDefaults(suiteName: suite) else { fatalError("No test defaults") }
        defer { defaults.removePersistentDomain(forName: suite) }
        var style = WidgetStyle.load(from: defaults)
        precondition(style == WidgetStyle())
        precondition(style.speed == .quarter && style.entry.duration / style.speed.rawValue == 960)
        style.apply(.ion)
        style.save(to: defaults)
        let legacy = WidgetStyle.load(from: defaults)
        precondition(legacy.speed == .quarter && legacy.paint == .gradient)
        precondition(legacy.display == WidgetStyle.Display())
        precondition(legacy.display.frame.ink == .token && legacy.signal.pitchResponse == 1)
        for trace in WidgetStyle.Trace.allCases {
            for ink in WidgetStyle.BorderInk.allCases {
                var widget = legacy
                widget.trace = trace
                widget.signal.pitchResponse = 1.25
                widget.display.frame.ink = ink
                widget.display.frame.lightBorder.hue = 80
                widget.display.frame.darkBorder.hue = 320
                for theme in [ColorScheme.light, .dark] {
                    let expected: [Color] = switch ink {
                    case .token: [Tokens.color("border-normal", theme)]
                    case .waveform: widget.colours(theme)
                    case .solid: [theme == .dark ? widget.display.frame.darkBorder.color : widget.display.frame.lightBorder.color]
                    }
                    precondition(widget.borderColours(theme) == expected)
                }
                widget.save(to: defaults)
                precondition(WidgetStyle.load(from: defaults) == widget)
            }
        }
        print("Passed: all trace and border modes, light and dark, saved settings")
        var custom = legacy
        custom.display.frame.insets = .init(top: 1, right: 9, bottom: 3, left: 13)
        custom.display.frame.beforeDisplay = 2
        custom.display.frame.afterDisplay = 7
        custom.display.frame.spacing = 6
        custom.display.frame.outline = "text-subtle"
        custom.display.lettering.offset.y = -1
        custom.display.timer.offset.x = 1
        custom.trace = .braid
        custom.signal.columns = 52
        custom.signal.flow = .mirror
        custom.waveRole = "bg-brand-strong"
        custom.revealRole = "text-strong"
        custom.save(to: defaults)
        precondition(WidgetStyle.load(from: defaults) == custom)
        let size = PanelLayout.size(for: .recording, control: 24, display: custom.display)
        precondition(size == CGSize(width: 225, height: 28))
        precondition(PanelLayout.size(for: .working, control: 24, display: custom.display) == size)
        precondition(legacy.display.frame.showsTimer && legacy.display.frame.showsActions)
        for timer in [true, false] {
            for actions in [true, false] {
                var variant = custom
                variant.display.frame.showsTimer = timer
                variant.display.frame.showsActions = actions
                variant.save(to: defaults)
                let saved = WidgetStyle.load(from: defaults)
                precondition(saved == variant)
                for control in [24.0, 28.0, 32.0] {
                    let expectedWidth = 126.0 + (timer ? 38 : 0) + (actions ? 13 + 2 * control : 0)
                    let expected = CGSize(width: expectedWidth, height: (actions ? control : 24) + 4)
                    for state: Voice.State in [.recording, .working] {
                        precondition(PanelLayout.size(for: state, control: control, display: saved.display) == expected)
                    }
                    for state: Voice.State in [.permission, .ready, .failed] {
                        precondition(PanelLayout.size(for: state, control: control, display: saved.display)
                                     == PanelLayout.size(for: state, control: control))
                    }
                }
            }
        }
        print("Passed: four saved timer/action combinations at three sizes, independent prompts")
        print("Passed: layout arithmetic, pixel shifts, slider steps and theme roles")
        style.display.lettering = .init(face: .dots, weight: .bold, size: 17, scale: 1.2, spacing: 1)
        style.display.timer.face = .mono
        style.display.words = .split
        style.display.lens.shadow = 0.75
        style.display.frame.width = 144
        let snapshot = style.display
        style.speed = .half
        style.entry.line.ms = 320
        style.entry.rectangle.curve = .smooth
        style.exit = style.entry.reversed
        precondition(style.exit.line.ms == 320 && style.exit.duration == style.entry.duration)
        precondition(abs(style.exit.line.curve.x1 - 0.64) < 0.00001)
        for preset in WidgetStyle.Preset.allCases {
            style.apply(preset)
            if let shader = preset.shader {
                precondition(style.trace == shader && style.trace.isShader && style.paint == .gradient)
            }
            precondition(style.entry.line.ms == 320 && style.exit.line.ms == 320)
            precondition(style.display == snapshot)
            let dark = style.dark
            style.light.start.hue = 75
            precondition(style.dark == dark)
            style.save(to: defaults)
            precondition(WidgetStyle.load(from: defaults) == style)
        }
        defaults.set(Data("invalid".utf8), forKey: WidgetStyle.key)
        precondition(WidgetStyle.load(from: defaults) == WidgetStyle())
        print("Passed: independent theme colours, preset persistence, timing reversal and recovery")
    }

    static func checkLayout() {
        // A laptop below an external screen has negative AppKit Y coordinates.
        let area = NSRect(x: 182, y: -982, width: 1512, height: 949)
        let compact = PanelLayout.size(for: .recording, control: 24)
        let initial = PanelLayout.frame(in: area, size: compact, top: false)
        precondition(initial == NSRect(x: 834, y: -954, width: 208, height: 32))
        let oversized = NSRect(x: 728, y: -1675, width: 420, height: 889)
        let recovered = PanelLayout.frame(in: area, size: compact, top: false, keeping: oversized)
        precondition(area.contains(recovered) && recovered.size == compact)
        for control in Tokens.shared.controls {
            let size = PanelLayout.size(for: .recording, control: control.height)
            precondition(size.height == control.height + 8 && size.width == 160 + 2 * control.height)
            precondition(PanelLayout.size(for: .working, control: control.height) == size)
            for stroke in [1.0, 2, 8] {
                let dot = PanelReveal.size(size, stroke: stroke, line: 0, rectangle: 0)
                let line = PanelReveal.size(size, stroke: stroke, line: 1, rectangle: 0)
                precondition(dot == CGSize(width: stroke, height: stroke))
                precondition(line == CGSize(width: size.width, height: stroke))
                precondition(PanelReveal.size(size, stroke: stroke, line: 1, rectangle: 1) == size)
            }
            for top in [false, true] {
                let start = PanelLayout.frame(in: area, size: size, top: top)
                let moved = start.offsetBy(dx: -80, dy: top ? -15 : 15)
                let notice = PanelLayout.size(for: .failed, control: control.height)
                let error = PanelLayout.frame(in: area, size: notice, top: top, keeping: moved)
                precondition(error.midX == moved.midX && error.height == 112 && area.contains(error))
                precondition(top ? error.maxY == moved.maxY : error.minY == moved.minY)
                let other = NSRect(x: -1280, y: 0, width: 1280, height: 720)
                precondition(other.contains(PanelLayout.frame(in: other, size: size, top: top, keeping: moved)))
            }
        }
        print("Passed: panel recovery, dragged positions and display changes")
    }

    @MainActor
    static func checkPanel(_ voice: Voice) async throws {
        // ImageRenderer alone doesn't exercise NSHostingView window resizing.
        voice.show()
        guard let main = voice.preferences else { fatalError("Missing main window") }
        precondition(main.isVisible && NSApp.activationPolicy() == .regular && voice.panel == nil)
        precondition(main.styleMask.contains(.titled) && main.isMovable && !main.isMovableByWindowBackground,
                     "Settings must move by its title bar without stealing slider drags")
        main.close()
        precondition(!main.isVisible && NSApp.activationPolicy() == .regular)
        voice.state = .recording
        voice.present()
        defer { voice.cancel() }
        guard let panel = voice.panel, let screen = panel.screen else {
            fatalError("Window test requires a Mac display")
        }
        precondition(panel.isMovable && panel.styleMask.contains(.nonactivatingPanel))
        precondition(!panel.hasShadow, "A system window shadow adds a second outline outside the widget")
        precondition(!panel.canBecomeKey && !panel.canBecomeMain && !panel.isKeyWindow)
        precondition(!main.isVisible && NSApp.activationPolicy() == .regular)
        for state: Voice.State in [.recording, .ready, .working, .failed] {
            voice.state = state
            try await Task.sleep(for: .milliseconds(120))
            let frame = panel.frame
            print("Panel", state, frame)
            precondition(frame.size == PanelLayout.size(for: state, control: Tokens.shared.controls[voice.size].height))
            precondition(screen.visibleFrame.contains(frame) && panel.contentView?.bounds.size == frame.size)
            if state == .ready { panel.setFrameOrigin(NSPoint(x: frame.minX + 50, y: frame.minY)) }
            if state == .failed { precondition(abs(frame.midX - screen.visibleFrame.midX - 50) < 1) }
        }
        voice.state = .recording
        let previous = voice.widget
        voice.widget.display.frame = .init(width: 144, height: 40, radius: 16, padding: 10, spacing: 12)
        voice.widget.display.timer = .init(face: .dots, size: 18, scale: 1.4, spacing: 3)
        let largest = panel.frame.size
        precondition(largest == CGSize(width: 252 + Tokens.shared.controls[voice.size].height * 2, height: 60))
        voice.state = .working
        precondition(panel.frame.size == largest && screen.visibleFrame.contains(panel.frame))
        voice.widget = previous
        voice.deliver("Example", keep: false, insert: nil)
        precondition(voice.state == .idle && (!panel.isVisible || panel.ignoresMouseEvents))
        try await Task.sleep(for: .milliseconds(voice.widget.exit.duration / voice.widget.speed.rawValue + 160))
        precondition(!panel.isVisible && voice.state == .idle && voice.pendingCopy == nil)
        voice.cancel()
        precondition(!panel.isVisible)
        _ = voice.applicationShouldHandleReopen(NSApp, hasVisibleWindows: false)
        precondition(main.isVisible && NSApp.activationPolicy() == .regular && !panel.isVisible)
        try await checkVocabulary(voice, window: main)
        main.close()
        print("Passed: Dock window, compact recording and no panel when insertion is blocked")
    }

    @MainActor
    static func checkVocabulary(_ voice: Voice, window: NSWindow) async throws {
        let previous = voice.words
        defer { voice.cancel(); voice.words = previous }
        voice.page = .dictation
        voice.words = "Sample"
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        try await Task.sleep(for: .milliseconds(200))
        @MainActor func vocabulary(in view: NSView) -> NSTextField? {
            if let field = view as? NSTextField, field.stringValue == "Sample" { return field }
            for child in view.subviews {
                if let field = vocabulary(in: child) { return field }
            }
            return nil
        }
        guard let root = window.contentView, let field = vocabulary(in: root),
              window.makeFirstResponder(field), let editor = field.currentEditor() as? NSTextView
        else { fatalError("Could not focus Vocabulary") }

        // Exercise the real SwiftUI binding and panel with a synthetic result.
        @MainActor func record() async throws {
            precondition(window.isKeyWindow && NSWorkspace.shared.frontmostApplication?.processIdentifier == getpid(),
                         "Window test needs the test app in the foreground")
            precondition(voice.prepareRecording(reviewOnly: false))
            voice.present()
            for state: Voice.State in [.recording, .working] {
                voice.state = state
                try await Task.sleep(for: .milliseconds(100))
                precondition(field.isEnabled, "Vocabulary disabled during dictation")
                precondition(field.currentEditor() === editor, "Vocabulary lost its field editor")
                precondition(window.isKeyWindow, "Settings lost key status")
            }
        }
        editor.setSelectedRange(NSRange(location: 1, length: 3))
        try await record()
        voice.deliver("OK", keep: false)
        precondition(field.stringValue == "SOKle" && voice.words == "SOKle")
        precondition(editor.selectedRange() == NSRange(location: 3, length: 0))
        try await record()
        voice.deliver("!", keep: false)
        precondition(voice.words == "SOK!le" && voice.deliveryNote.isEmpty)
        try await record()
        editor.setSelectedRange(NSRange(location: 0, length: 0))
        voice.deliver("Moved", keep: false)
        precondition(voice.words == "SOK!le" && !voice.deliveryNote.isEmpty)
        print("Passed: Vocabulary focus, selection replacement, caret insertion and moved-caret fallback")
    }
}
