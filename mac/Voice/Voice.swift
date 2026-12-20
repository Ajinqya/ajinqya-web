import AppKit
import AVFoundation
import SwiftUI

enum PanelLayout {
    static let gap: CGFloat = 4

    static func size(for state: Voice.State, control: CGFloat, notice: Bool = false,
                     display: WidgetStyle.Display = .init()) -> CGSize {
        if notice || state == .failed { return CGSize(width: 304, height: 112) }
        if state == .ready || state == .permission { return CGSize(width: 208, height: 40) }
        // Keep the meter's dimensions and padding when either neighbour is hidden.
        let frame = display.frame
        let edges = frame.insets
        let timer = frame.showsTimer ? display.timer.timerWidth - 4 + frame.beforeDisplay : 0
        let actions = frame.showsActions ? 2 * control + frame.afterDisplay + frame.spacing : 0
        return CGSize(width: edges.left + timer + frame.width + actions + edges.right,
                      height: max(frame.showsActions ? control : 0, frame.height) + edges.top + edges.bottom)
    }

    static func frame(in area: NSRect, size: CGSize, top: Bool, keeping previous: NSRect? = nil) -> NSRect {
        let w = min(size.width, area.width)
        let h = min(size.height, area.height)
        let x = (previous?.midX ?? area.midX) - w / 2
        let y: CGFloat
        if let previous {
            // Grow away from the nearer edge when a notice appears.
            y = previous.midY > area.midY ? previous.maxY - h : previous.minY
        } else {
            y = top ? area.maxY - h - 28 : area.minY + 28
        }
        return NSRect(x: min(max(x, area.minX), area.maxX - w),
                      y: min(max(y, area.minY), area.maxY - h), width: w, height: h)
    }
}

// A nonactivating panel can still take keyboard focus without activating
// its app. The recording controls must never become the key window.
private final class RecordingPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

#if !VOICE_TESTS
@main
#endif
@MainActor
final class Voice: NSObject, NSApplicationDelegate, ObservableObject {
    enum State { case idle, permission, recording, ready, working, failed }
    @Published var state = State.idle {
        didSet {
            keys.allowEscape(state != .idle)
            let active = state == .permission || state == .recording
            if active != (oldValue == .permission || oldValue == .recording) {
                stopAvailable = keys.armStop(active ? stopGesture : nil)
            }
            resizePanel()
        }
    }
    @Published var message = "" { didSet { resizePanel() } }
    @Published private(set) var insertionAllowed = AXIsProcessTrusted()
    @Published private(set) var deliveryNote = ""
    @Published private(set) var pendingCopy: String?
    @Published var shortcutAvailable = false
    enum Page: String, CaseIterable {
        case dictation = "Dictation", shortcut = "Shortcut", appearance = "Appearance", widget = "Widget", review = "Review", history = "History"
    }
    let review = ReviewSession()
    @Published private(set) var forReview = false
    @Published var widget = WidgetStyle.load() {
        didSet {
            widget.save()
            if oldValue.display.frame != widget.display.frame ||
                oldValue.display.timer.timerWidth != widget.display.timer.timerWidth { resizePanel() }
        }
    }
    @AppStorage("liveWords") var liveWords = true {
        willSet { objectWillChange.send() }
        didSet { if !liveWords { clearCaption() } }
    }
    @Published private(set) var caption = ""
    private var captionTask: Task<Void, Never>?
    private var fadeCaption: Task<Void, Never>?
    @Published var page: Page = .dictation
    // No custom chord means the passive double Option gesture.
    @Published private(set) var shortcut: Shortcut?
    var shortcutLabel: String { shortcut?.label ?? "Double Option" }
    @Published private(set) var stopGesture = StopGesture.same
    @Published private(set) var stopAvailable = true
    var stopLabel: String {
        switch stopGesture {
        case .legacy: holdKey == .off ? shortcutLabel : "\(shortcutLabel) or tap \(holdKey.rawValue)"
        case .same: shortcutLabel
        case .doubleOption: "Double Option"
        case .tap(let key): "Tap \(key.rawValue)"
        case .chord(let key): key.label
        }
    }
    private var canStopWithShortcut: Bool {
        if stopGesture == .same || stopGesture == .legacy {
            return shortcut == nil || shortcutAvailable
        }
        return stopAvailable
    }

    var stopHint: String {
        if trigger.isHolding { return "Release \(holdKey.rawValue) to stop" }
        return canStopWithShortcut ? "Stop: \(stopLabel)" : "Shortcut unavailable. Click the checkmark to stop"
    }
    @AppStorage("holdKey") var holdKey = HoldKey.option {
        willSet { objectWillChange.send() }
        didSet {
            keys.holdKey = holdKey
            trigger = Trigger()
        }
    }
    var shortcutHint: String {
        let start = shortcut.map { "Press \($0.label)" } ?? "Double-tap Option"
        if stopGesture == .same { return "\(start) to start. Repeat to stop" }
        return "\(start) to start. Stop: \(stopLabel)"
    }
    enum BindingTarget { case start, stop }
    @Published private(set) var bindingTarget: BindingTarget?
    var capturing: Bool { bindingTarget != nil }
    @Published private(set) var shortcutIssue = ""
    let history: History
    let account = AccountHistory()
    private var historyConsent: UUID?
    private let writeClipboard: (String) -> Bool
    private let play: (NSSound) -> Void

    init(history: History = History(),
         writeClipboard: @escaping (String) -> Bool = { Voice.copy($0, to: .general) },
         play: @escaping (NSSound) -> Void = { $0.play() }) {
        self.history = history
        self.writeClipboard = writeClipboard
        self.play = play
        super.init()
        if let data = UserDefaults.standard.data(forKey: "shortcut"),
           let saved = try? JSONDecoder().decode(Shortcut.self, from: data) {
            shortcut = saved
            stopGesture = .legacy
        }
        if let data = UserDefaults.standard.data(forKey: "stopGesture"),
           let saved = try? JSONDecoder().decode(StopGesture.self, from: data),
           !saved.conflicts(with: shortcut), saved != .tap(.off) {
            stopGesture = saved
        }
    }
    var levels: [Double] { recorder?.clip.levels ?? [] }
    var widgetClip: Clip? { recorder?.clip }
    @Published var preferredMic = UserDefaults.standard.string(forKey: "voice.input") ?? "" {
        didSet {
            UserDefaults.standard.set(preferredMic, forKey: "voice.input")
            if backupMic == preferredMic && !backupMic.isEmpty { backupMic = "" }
        }
    }
    @Published var backupMic = UserDefaults.standard.string(forKey: "voice.backup") ?? "" {
        didSet { UserDefaults.standard.set(backupMic, forKey: "voice.backup") }
    }
    @Published private(set) var microphones: [Microphone] = []
    @Published private(set) var systemMic: String?
    @Published private(set) var lidClosed = false
    @Published private(set) var inputIssue = false
    var panelDisplay: WidgetStyle.Display {
        var display = widget.display
        // Keep a way to stop a take if macOS declined the keyboard shortcut.
        if state == .recording && !canStopWithShortcut {
            display.frame.showsActions = true
        }
        return display
    }
    var activeMic: String? { recorder?.source.name }
    var route: [Microphone] {
        Microphone.route(microphones, primary: preferredMic, backup: backupMic, system: systemMic, closed: lidClosed)
    }

    func refreshInputs() {
        microphones = Microphone.discover()
        systemMic = AVCaptureDevice.default(for: .audio)?.uniqueID
        lidClosed = Microphone.lidClosed
    }

    func chooseInput() {
        cancel()
        page = .dictation
        show()
    }

    @AppStorage("sendOnStop") var sendOnStop = false { willSet { objectWillChange.send() } }
    @AppStorage("insertOnSuccess") var insertOnSuccess = true { willSet { objectWillChange.send() } }
    @AppStorage("cleanup") var cleanup = "smart" { willSet { objectWillChange.send() } }
    @AppStorage("startSound") var startSound = "Pop" { willSet { objectWillChange.send() } }
    @AppStorage("endSound") var endSound = "Bottle" { willSet { objectWillChange.send() } }
    @AppStorage("soundVolume") var soundVolume = 0.5 { willSet { objectWillChange.send() } }
    @AppStorage("words") var words = "Ajinkya, ajinqya.com, Clueso, Workbench" { willSet { objectWillChange.send() } }
    @AppStorage("model") var model = "large" { willSet { objectWillChange.send() } }
    @AppStorage("language") var language = "" { willSet { objectWillChange.send() } }
    @AppStorage("appearance") var appearance = "system" { willSet { objectWillChange.send() } }
    @AppStorage("size") var size = 1 { willSet { objectWillChange.send() } }
    @AppStorage("placement") var placement = "bottom" { willSet { objectWillChange.send() } }
    @AppStorage("saveHistory") var saveHistory = false { willSet { objectWillChange.send() } }

    private let keys = Shortcuts()
    private var recorder: Recorder?
    private var item: NSStatusItem?
    private(set) var panel: NSPanel?
    private var restingFrame: NSRect?
    private(set) var preferences: NSWindow?
    private(set) var previewWindow: NSWindow?
    private var tuner: TunerWindow?
    private var audio: Clip?
    private var started: ContinuousClock.Instant?
    private var stoppedSeconds = 0
    var elapsed: Int {
        guard let started else { return stoppedSeconds }
        return min(Clip.limitSeconds, Int(started.duration(to: .now).components.seconds))
    }
    @Published private(set) var closing: State?
    private var target: ((String, Bool) -> Bool)?
    private var recordingApp: pid_t?
    private var focusRetry: Task<Void, Never>?
    private var task: Task<Void, Never>?
    private var trigger = Trigger()
    private var keyMonitor: Any?
    private var cue: NSSound?
    static let sounds = ["Off", "Basso", "Blow", "Bottle", "Frog", "Funk", "Glass", "Hero",
                         "Morse", "Ping", "Pop", "Purr", "Sosumi", "Submarine", "Tink"]
    private var lastActivation: NSObjectProtocol?

    static func main() {
        signal(SIGPIPE, SIG_IGN)
        let app = NSApplication.shared
        let voice = Voice()
        app.delegate = voice
        app.setActivationPolicy(.regular)
        withExtendedLifetime(voice) { app.run() }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        installMenu()
        let status = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        status.button?.title = "Voice"
        status.button?.target = self
        status.button?.action = #selector(show)
        status.button?.sendAction(on: .leftMouseDown)
        item = status
        keys.action = { [weak self] input in
            guard let self else { return }
            if previewWindow?.isKeyWindow == true, state == .idle {
                trigger = Trigger()
                return
            }
            if capturing {
                if case .doubleOption = input { captureChoice(nil) }
                if case .shortcut(true) = input { captureChoice(shortcut) }
                return
            }
            switch trigger.handle(input, state: state, doubleOption: shortcut == nil, stop: stopGesture) {
            case .start: begin()
            case .stop: stop()
            case .cancel: cancel()
            case nil: break
            }
        }
        shortcutAvailable = keys.install(shortcut)
        keys.holdKey = holdKey
        keys.observeModifier()
        let center = NSWorkspace.shared.notificationCenter
        lastActivation = center.addObserver(forName: NSWorkspace.didActivateApplicationNotification,
                                            object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self, let pid = self.recordingApp,
                      let active = NSWorkspace.shared.frontmostApplication,
                      active.processIdentifier != pid else { return }
                self.focusRetry?.cancel()
                self.target = nil
                self.recordingApp = nil
            }
        }
        center.addObserver(self, selector: #selector(cancel), name: NSWorkspace.willSleepNotification, object: nil)
        center.addObserver(self, selector: #selector(cancel), name: NSWorkspace.sessionDidResignActiveNotification, object: nil)
        show()
    }

    private func installMenu() {
        let menu = NSMenu()
        func submenu(_ title: String) -> NSMenu {
            let child = NSMenu(title: title)
            menu.addItem(withTitle: title, action: nil, keyEquivalent: "").submenu = child
            return child
        }
        let app = submenu("Workbench Voice")
        app.addItem(withTitle: "Show Workbench Voice", action: #selector(show), keyEquivalent: ",").target = self
        app.addItem(.separator())
        app.addItem(withTitle: "Quit Workbench Voice", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let edit = submenu("Edit")
        edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        let window = submenu("Window")
        window.addItem(withTitle: "Guitar Tuner", action: #selector(showTuner), keyEquivalent: "").target = self
        let preview = window.addItem(withTitle: "State Preview", action: #selector(showStatePreview), keyEquivalent: "p")
        preview.keyEquivalentModifierMask = [.option, .command]
        preview.target = self
        window.addItem(.separator())
        window.addItem(withTitle: "Minimise", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        window.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        NSApp.mainMenu = menu
    }

    @objc func showTuner() {
        guard state == .idle else { return }
        stopCapture()
        review.stopPlayback()
        if tuner == nil { tuner = TunerWindow { [weak self] in self?.state == .idle } }
        tuner?.open()
    }

    @objc func showStatePreview() {
        stopCapture()
        if previewWindow == nil {
            let window = NSWindow(contentRect: NSRect(origin: .zero, size: StatePreview.size),
                                  styleMask: [.titled, .closable, .miniaturizable, .resizable],
                                  backing: .buffered, defer: false)
            window.title = "State preview"
            window.isReleasedWhenClosed = false
            window.contentMinSize = StatePreview.minimum
            let flow = PreviewFlow()
            let host = NSHostingView(rootView: StatePreview(voice: self, flow: flow))
            host.sizingOptions = []
            window.contentView = host
            NotificationCenter.default.addObserver(flow, selector: #selector(PreviewFlow.freeze),
                                                   name: NSWindow.willCloseNotification, object: window)
            window.center()
            previewWindow = window
        }
        NSApp.activate()
        if previewWindow?.isMiniaturized == true { previewWindow?.deminiaturize(nil) }
        previewWindow?.makeKeyAndOrderFront(nil)
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        show()
        return false
    }

    func applicationWillTerminate(_ notification: Notification) {
        recorder?.stop()
        tuner?.stop()
        review.clear()
        stopCapture()
        keys.uninstall()
    }

    func startCapture(_ target: BindingTarget = .start) {
        guard state == .idle, !capturing, preferences?.isKeyWindow == true else { return }
        trigger = Trigger()
        shortcutIssue = ""
        bindingTarget = target
        // Only listen inside Settings, and only while the user is choosing a key.
        keyMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] event in
            guard let self, self.preferences?.isKeyWindow == true, self.capturing else { return event }
            guard !event.isARepeat else { return nil }
            if event.keyCode == 53 { self.stopCapture() }
            else if let choice = Shortcut.capture(event) { self.captureChoice(choice) }
            else { self.shortcutIssue = "Use Control or Option, or combine Command with another modifier." }
            return nil
        }
    }

    @objc func stopCapture() {
        if let keyMonitor { NSEvent.removeMonitor(keyMonitor) }
        keyMonitor = nil
        bindingTarget = nil
        shortcutIssue = ""
    }

    private func captureChoice(_ choice: Shortcut?) {
        if bindingTarget == .stop {
            changeStop(choice.map(StopGesture.chord) ?? .doubleOption)
        } else { changeShortcut(choice) }
    }

    func changeStop(_ choice: StopGesture) {
        stopCapture()
        guard state == .idle else { return }
        guard !choice.conflicts(with: shortcut) else {
            shortcutIssue = "That starts recording. Choose Same as start to use it for both"
            return
        }
        guard keys.checkStop(choice) else {
            shortcutIssue = "That shortcut is unavailable. Try another combination."
            return
        }
        trigger = Trigger()
        stopGesture = choice
        UserDefaults.standard.set(try? JSONEncoder().encode(choice), forKey: "stopGesture")
    }

    func changeShortcut(_ choice: Shortcut?) {
        stopCapture()
        guard state == .idle else { return }
        if shortcutAvailable && choice == shortcut { return }
        guard !stopGesture.conflicts(with: choice) else {
            shortcutIssue = "That stops recording. Choose Same as start before changing Start"
            return
        }
        guard keys.replace(with: choice) else {
            shortcutIssue = "That shortcut is unavailable. Try another combination."
            return
        }
        trigger = Trigger()
        shortcut = choice
        shortcutAvailable = true
        if stopGesture == .legacy { changeStop(.same) }
        if let choice {
            UserDefaults.standard.set(try? JSONEncoder().encode(choice), forKey: "shortcut")
        } else {
            UserDefaults.standard.removeObject(forKey: "shortcut")
        }
    }

    func playSound(_ name: String) {
        cue?.stop()
        guard name != "Off", Self.sounds.contains(name),
              let sound = NSSound(named: name) else { return }
        sound.volume = Float(soundVolume)
        cue = sound
        play(sound)
    }

    func present() {
        closing = nil
        panel?.ignoresMouseEvents = false
        objectWillChange.send()
        if panel == nil {
            let window = RecordingPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                                        backing: .buffered, defer: false)
            window.becomesKeyOnlyIfNeeded = true
            window.isFloatingPanel = true
            window.isMovable = true
            window.level = .floating
            window.hidesOnDeactivate = false
            window.isReleasedWhenClosed = false
            window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
            // AppKit's shadow also draws a contrasting rim on borderless panels.
            // PanelReveal owns the entire outer edge, including the zero-width case.
            window.hasShadow = false
            window.isOpaque = false
            window.backgroundColor = .clear
            // AppKit owns the frame. A flexible SwiftUI spacer must not resize
            // the window to the screen height when the actions change.
            let host = NSHostingView(rootView: VoicePanel(voice: self, live: true))
            host.sizingOptions = []
            window.contentView = host
            panel = window
        }
        guard let screen = NSScreen.screens.first(where: { $0.frame.contains(NSEvent.mouseLocation) })
                ?? NSScreen.main else { return }
        position(on: screen, reset: panel?.screen != screen || restingFrame == nil)
        panel?.orderFrontRegardless()
    }

    func resizePanel(reset: Bool = false) {
        guard let panel, panel.isVisible, let screen = panel.screen ?? NSScreen.main else { return }
        position(on: screen, reset: reset)
    }

    func position(on screen: NSScreen, reset: Bool = false) {
        guard let panel else { return }
        let moved = !reset && panel.frame != restingFrame
        let control = Tokens.shared.controls[min(2, max(0, size))].height
        let panelSize = PanelLayout.size(for: state, control: control, notice: !message.isEmpty,
                                         display: panelDisplay)
        let frame = PanelLayout.frame(in: screen.visibleFrame, size: panelSize,
                                      top: placement == "top", keeping: moved ? panel.frame : nil)
        if frame != panel.frame { panel.setFrame(frame, display: true) }
        if !moved { restingFrame = panel.frame }
    }

    func applicationDidChangeScreenParameters(_ notification: Notification) {
        if preferences?.isVisible == true { refreshInputs() }
        guard let panel, panel.isVisible, let screen = panel.screen ?? NSScreen.main else { return }
        position(on: screen)
    }

    func applicationDidBecomeActive(_ notification: Notification) {
        refreshInputs()
        insertionAllowed = AXIsProcessTrusted()
    }

    func requestInsertionAccess() {
        insertionAllowed = AXIsProcessTrustedWithOptions(["AXTrustedCheckOptionPrompt": true] as CFDictionary)
    }

    // The Dock and menu bar reopen settings. The shortcut never activates them.
    @objc func show() {
        stopCapture()
        insertionAllowed = AXIsProcessTrusted()
        if preferences == nil {
            let window = NSWindow(contentRect: .zero, styleMask: [.titled, .closable, .miniaturizable],
                                  backing: .buffered, defer: false)
            window.title = "Workbench Voice"
            window.isReleasedWhenClosed = false
            let host = NSHostingView(rootView: Preferences(voice: self))
            host.sizingOptions = []
            window.contentView = host
            window.setContentSize(Preferences.windowSize)
            window.titlebarAppearsTransparent = true
            window.titleVisibility = .hidden
            // The SwiftUI scroll view treats slider tracks as window background.
            // Reserve window dragging for the title bar.
            window.isMovableByWindowBackground = false
            NotificationCenter.default.addObserver(self, selector: #selector(stopCapture),
                name: NSWindow.didResignKeyNotification, object: window)
            NotificationCenter.default.addObserver(self, selector: #selector(closePreferences),
                name: NSWindow.willCloseNotification, object: window)
            window.center()
            preferences = window
        }
        NSApp.activate()
        if preferences?.isMiniaturized == true { preferences?.deminiaturize(nil) }
        preferences?.makeKeyAndOrderFront(nil)
    }

    @objc func closePreferences() {
        stopCapture()
        if forReview { cancel() }
        review.clear()
    }

    func prepareRecording(reviewOnly: Bool) -> Bool {
        guard state == .idle, pendingCopy == nil, !reviewOnly || review.takes.count < 2 else { return false }
        tuner?.stop()
        review.stopPlayback()
        forReview = reviewOnly
        historyConsent = reviewOnly ? nil : account.consent
        inputIssue = false
        stopCapture()
        task?.cancel()
        deliveryNote = ""
        message = ""
        insertionAllowed = AXIsProcessTrusted()
        focusRetry?.cancel()
        target = nil
        recordingApp = nil
        if !reviewOnly && insertOnSuccess {
            recordingApp = NSWorkspace.shared.frontmostApplication?.processIdentifier
            if recordingApp == getpid() {
                target = Destination.localInsertion()
            } else {
                focusRetry = Destination.capture { [weak self] in self?.target = $0.insert }
            }
        }
        return true
    }

    func begin(reviewOnly: Bool = false) {
        if pendingCopy != nil {
            trigger.endSession()
            page = .dictation
            show()
            return
        }
        guard prepareRecording(reviewOnly: reviewOnly) else { return }
        closing = nil
        switch AVCaptureDevice.authorizationStatus(for: .audio) {
        case .authorized: listen()
        case .notDetermined:
            state = .permission
            present()
            task = Task {
                let granted = await AVCaptureDevice.requestAccess(for: .audio)
                guard !Task.isCancelled else { return }
                finishMicrophoneRequest(granted: granted, start: listen)
            }
        default:
            forReview = false
            message = "Allow Microphone in System Settings > Privacy & Security."
            present()
        }
    }

    func finishMicrophoneRequest(granted: Bool, start: () -> Void) {
        guard state == .permission else { return }
        // The system prompt can swallow a modifier release. Never start a
        // hold-to-talk session after the person has let go.
        if trigger.isHolding && holdKey.flag.map({ NSEvent.modifierFlags.contains($0) }) != true {
            cancel()
        } else if granted {
            start()
        } else {
            forReview = false
            state = .idle
            trigger.endSession()
            message = "Allow Microphone in System Settings > Privacy & Security."
        }
    }

    private func listen() {
        // Dismiss the first-use prompt before trying the primary and backup inputs.
        panel?.orderOut(nil)
        refreshInputs()
        state = .permission
        connect(route[...])
    }

    func connect(_ choices: ArraySlice<Microphone>, showPanel: @escaping (Voice) -> Void = { $0.present() },
                 open: @escaping (Recorder) -> Void = { $0.start() }) {
        guard state == .permission else { return }
        guard let mic = choices.first else {
            reset()
            inputIssue = true
            message = "No microphone available. Choose another input"
            showPanel(self)
            return
        }
        let attempt = Recorder(mic) { [weak self] source, event in
            guard let self, self.recorder === source else { return }
            switch event {
            case .unavailable:
                self.recorder = nil
                self.connect(choices.dropFirst(), showPanel: showPanel, open: open)
            case .live:
                self.finishMicrophoneRequest(granted: true) {
                    self.recordingBegan()
                    showPanel(self)
                }
            case .lost:
                self.stop(interrupted: true)
            }
        }
        recorder = attempt
        open(attempt)
    }

    func recordingBegan() {
        started = .now
        state = .recording
        playSound(startSound)
        if !forReview, liveWords, let clip = recorder?.clip {
            captionTask = Task { [weak self, language] in
                await LiveSpeech.listen(to: clip, language: language) { [weak self] word in
                    guard !Task.isCancelled, let self, self.state == .recording, self.liveWords,
                          self.recorder?.clip === clip else { return }
                    self.caption = word
                    self.fadeCaption?.cancel()
                    self.fadeCaption = Task { [weak self] in
                        try? await Task.sleep(for: .milliseconds(1400))
                        if !Task.isCancelled { self?.caption = "" }
                    }
                }
            }
        }
        item?.button?.title = "Voice •"
        task = Task {
            try? await Task.sleep(for: .seconds(Clip.limitSeconds))
            if !Task.isCancelled { stop(atLimit: true) }
        }
    }

    private func clearCaption() {
        fadeCaption?.cancel()
        fadeCaption = nil
        captionTask?.cancel()
        captionTask = nil
        caption = ""
    }

    // Stop capture before playing the cue. Delivery and dismissal stay silent.
    private func endRecording() -> Clip? {
        clearCaption()
        focusRetry?.cancel()
        focusRetry = nil
        let clip = recorder?.clip
        recorder?.stop()
        recorder = nil
        if state == .recording {
            stoppedSeconds = elapsed
            started = nil
            playSound(endSound)
        }
        return clip
    }

    func stop(atLimit: Bool = false, interrupted: Bool = false) {
        guard state == .recording else { return }
        task?.cancel()
        item?.button?.title = "Voice"
        trigger.endSession()
        guard let clip = endRecording(), clip.seconds >= 0.25 else {
            forReview = false
            state = .idle
            message = "That recording was too short. Try again and wait for the bars to move before you stop"
            return
        }
        finishClip(clip, atLimit: atLimit, interrupted: interrupted)
    }

    func finishClip(_ clip: Clip, atLimit: Bool, interrupted: Bool = false) {
        // This branch must precede every dictation path, including On stop,
        // retry and the ten-minute confirmation.
        if forReview {
            state = .working
            task = Task {
                do {
                    let analysis = try await SpeechAnalysis.measure(clip)
                    let wav = try await clip.wav()
                    try Task.checkCancellation()
                    review.add(SpeakingTake(wav: wav, analysis: analysis), clip: clip, language: language)
                    reset()
                    page = .review
                } catch {
                    guard !Task.isCancelled else { return }
                    reset()
                    message = "Couldn’t analyse this take. Record it again"
                    present()
                }
            }
            return
        }
        // The audio buffer can fill before the main-thread timer fires.
        let reachedLimit = atLimit || clip.seconds >= Double(Clip.limitSeconds)
        audio = clip
        if interrupted {
            message = "Microphone disconnected. Transcribe what Voice captured or discard it"
        } else if reachedLimit {
            message = "Voice stopped at \(Clip.limitSeconds / 60) minutes. Choose Transcribe to use this recording."
        }
        if sendOnStop && !reachedLimit && !interrupted {
            startTranscription(clip)
        } else {
            state = .ready
        }
    }

    func transcribe() {
        guard let audio, state == .ready || state == .failed else { return }
        startTranscription(audio)
    }

    private func startTranscription(_ clip: Clip) {
        guard let script = Bundle.main.url(forResource: "transcribe", withExtension: "mjs") else {
            state = .failed
            message = "Couldn’t run the local helper. Rebuild Workbench Voice."
            return
        }
        let options = Options(model: model, words: words, language: language, cleanup: cleanup)
        let keep = saveHistory
        message = ""
        state = .working
        task = Task {
            do {
                let data = try await clip.wav(forUpload: true)
                try Task.checkCancellation()
                let output = try await options.send(data, node: Tokens.shared.node, script: script)
                guard !Task.isCancelled else { return }
                guard let transcript = output.text, !transcript.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                    message = output.error ?? "No speech detected."
                    state = .failed
                    return
                }
                deliver(transcript, keep: keep && saveHistory)
            } catch {
                guard !Task.isCancelled else { return }
                message = "Couldn’t run the local helper. Rebuild Workbench Voice."
                state = .failed
            }
        }
    }

    // A failed insertion or history write must never block the clipboard.
    func deliver(_ transcript: String, keep: Bool, insert: ((String, Bool) -> Bool)? = nil) {
        guard state == .working, pendingCopy == nil,
              !transcript.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        let copied = writeClipboard(transcript)
        let inserted = insertOnSuccess && (insert ?? target)?(transcript, copied) == true
        let saved = !keep || history.save(transcript)
        if let historyConsent { account.save(transcript, consent: historyConsent) }
        reset()
        if !copied {
            pendingCopy = transcript
            deliveryNote = "Couldn’t copy. Retry or discard the text"
        } else if !saved {
            deliveryNote = "Copied, but couldn’t save to history."
        } else if insertOnSuccess && !inserted {
            insertionAllowed = AXIsProcessTrusted()
            deliveryNote = "Couldn't paste it here. Your text is copied. Press ⌘V to paste"
        }
    }

    static func copy(_ text: String, to board: NSPasteboard) -> Bool {
        board.clearContents()
        return board.setString(text, forType: .string)
    }

    func retryCopy() {
        guard let pendingCopy, writeClipboard(pendingCopy) else { return }
        self.pendingCopy = nil
        deliveryNote = "Copied."
    }

    func discardCopy() {
        pendingCopy = nil
        deliveryNote = ""
    }

    @objc func cancel() {
        stopCapture()
        reset()
    }

    func reset() {
        inputIssue = false
        // Finish the work now. Only the visual shell waits for the exit.
        if (state == .recording || state == .working), panel?.isVisible == true,
           !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion {
            panel?.ignoresMouseEvents = true
            closing = state
        } else {
            closing = nil
            panel?.orderOut(nil)
        }
        task?.cancel()
        task = nil
        _ = endRecording()
        trigger.endSession()
        if pendingCopy == nil { deliveryNote = "" }
        target = nil
        recordingApp = nil
        audio = nil
        historyConsent = nil
        forReview = false
        message = ""
        state = .idle
        item?.button?.title = "Voice"
    }

    func finishClosing() {
        guard closing != nil, state == .idle else { return }
        panel?.orderOut(nil)
        closing = nil
    }
}
