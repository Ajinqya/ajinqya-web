import SwiftUI

// A separate state machine with no recorder, delivery destination or provider.
@MainActor
final class PreviewFlow: NSObject, ObservableObject {
    enum Step: String, CaseIterable {
        case processing = "Processing", delivered = "Delivered", draft = "Draft review", recovery = "Recovery"
        case recording = "Recording", ready = "Ready", first = "First use"

        var question: String {
            switch self {
            case .processing: "Can I tell when the recording stops and when it leaves my Mac?"
            case .delivered: "Can I see where my words landed without losing my place?"
            case .draft: "Can I spot a change in meaning and keep my wording?"
            case .recovery: "What survived, and can I finish without starting over?"
            case .recording: "Is the microphone live, and how do I stop or discard?"
            case .ready: "Can I start a new thought with history turned off?"
            case .first: "Do I understand who receives the recording before I try it?"
            }
        }
    }

    enum Result: String, CaseIterable {
        case draft = "Review draft", insert = "Insert text", failure = "Recovery"
    }

    enum Issue: String, CaseIterable {
        case network = "Offline", focus = "Focus moved", clipboard = "Clipboard failed"
        case silent = "No speech", limit = "Ten-minute limit", mic = "Mic denied", shortcut = "Shortcut busy"

        var message: String {
            switch self {
            case .network: "You’re offline. Your recording is still here. Reconnect and try again"
            case .focus: "Couldn't paste it here. Your text is copied. Press ⌘V to paste"
            case .clipboard: "Couldn’t copy. Your draft is still here"
            case .silent: "Couldn’t make out what you said. Try recording again"
            case .limit: "Recording stopped at 10 minutes. Choose Transcribe to send the clip to Groq"
            case .mic: "Allow microphone access in System Settings, then record again"
            case .shortcut: "That shortcut is in use. Choose Record to start without it"
            }
        }

        var action: String {
            switch self {
            case .network: "Retry"
            case .focus: "Paste"
            case .clipboard: "Copy again"
            case .limit: "Transcribe"
            case .mic: "Allow access"
            case .silent, .shortcut: "Record"
            }
        }
    }

    enum Sample: String, CaseIterable {
        case timing = "Timing", number = "Number", request = "Long prompt"

        var transcript: String {
            switch self {
            case .timing: "I mean, keep the animation fixed and let people change the colours later."
            case .number: "Use a corner radius of 16 points. Keep the padding as it is."
            case .request: "I was thinking we could let people customise the whole widget. Actually, let’s hold off. Keep the design and animation fixed for launch. We could look at colours, fonts and corner radius later. Show me the recording and processing states in both themes before we decide."
            }
        }
        var original: String {
            switch self {
            case .timing: "later"
            case .number: "16"
            case .request: "could look at"
            }
        }
        var change: String {
            switch self {
            case .timing: "now"
            case .number: "18"
            case .request: "will add"
            }
        }
        var cleaned: String {
            transcript.replacingOccurrences(of: "I mean, keep", with: "Keep")
        }
        var proposal: String { cleaned.replacingOccurrences(of: original, with: change) }

        // Hand-authored alternatives for the sample only. Never rewrite free text.
        var phrase: (word: String, meaning: String, example: String) {
            switch self {
            case .timing:
                ("Defer", "Put something off until a later time.",
                 "Keep the animation fixed. Defer colour customisation.")
            case .number:
                ("Retain", "Keep something as it is.",
                 "Use a corner radius of 16 points and retain the existing padding.")
            case .request:
                ("Revisit", "Consider something again, without committing to a change.",
                 "Keep the widget design and animation fixed for launch. We could revisit colours, fonts and corner radius later. Show both themes for recording and processing before we decide.")
            }
        }
    }

    @Published private(set) var step = Step.processing
    @Published private(set) var playing = false
    @Published private(set) var closing = false
    @Published private(set) var waiting = false
    @Published var result = Result.draft
    @Published var issue = Issue.network
    @Published var askFirst = false
    @Published var delay = 1.2
    @Published var draft = Sample.timing.cleaned { didSet { copied = false } }
    @Published var sample = Sample.timing {
        didSet { draft = sample.cleaned; beforeRephrase = nil; copied = false }
    }
    @Published var copied = false
    @Published var beforeRephrase: String?
    private var task: Task<Void, Never>?
    private var target = Step.draft

    var inserted: Bool { step == .delivered || (closing && target == .delivered) }

    @objc func freeze() {
        task?.cancel()
        task = nil
        playing = false
        closing = false
    }

    func show(_ next: Step) {
        freeze()
        step = next
        waiting = next == .processing && askFirst
        copied = false
    }

    func replay() {
        if result == .failure && [.mic, .shortcut].contains(issue) {
            show(.recovery)
            return
        }
        show(.recording)
        playing = true
        task = Task { [weak self] in
            try? await Task.sleep(for: .milliseconds(950))
            guard !Task.isCancelled else { return }
            self?.stop()
        }
    }

    func stop() {
        if result == .failure && [.limit, .silent].contains(issue) {
            show(.recovery)
            return
        }
        show(.processing)
        if !waiting { process() }
    }

    func process(retry: Bool = false) {
        show(.processing)
        waiting = false
        target = retry ? .draft : destination
        playing = true
        let seconds = delay
        task = Task { [weak self] in
            try? await Task.sleep(for: .seconds(seconds))
            guard !Task.isCancelled else { return }
            self?.closing = true
        }
    }

    private var destination: Step {
        switch result {
        case .draft: .draft
        case .insert: .delivered
        case .failure: .recovery
        }
    }

    func finishExit() {
        guard closing else { return }
        show(target)
    }

    func recover() {
        switch issue {
        case .network, .limit: process(retry: true)
        case .focus: show(.delivered)
        case .clipboard: show(.draft); copied = true
        case .silent, .mic, .shortcut: show(.recording)
        }
    }
}
