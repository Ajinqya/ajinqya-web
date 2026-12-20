import SwiftUI
import AppKit
import AVFoundation

struct Tokens: Decodable, Sendable {
    struct Control: Decodable, Sendable {
        let height, padding, label, radius, icon: CGFloat
    }
    struct Drawing: Decodable {
        let path: String
        let grid: Int
    }
    struct Tabs: Decodable {
        let padding, gap, labelSize, height, thickness: CGFloat
    }
    struct Segments: Decodable {
        struct Roles: Decodable { let track, selection, label, active: String }
        let padding, gap, labelSize, height, inset, radius: CGFloat
        let roles: Roles
    }
    let light, dark: [String: [Double]]
    let controls: [Control]
    let family: String
    let type: [String: CGFloat]
    let drawings: [String: [String: Drawing]]
    let tabs: Segments
    let line: Tabs
    struct SliderRecipe: Decodable {
        struct Roles: Decodable { let rail, fill, handle: String }
        let roles: Roles
        let track, thumb, radius, growth, duration: Double
    }
    let slider: SliderRecipe
    let strokeRoles: [String]
    let duration, press: Double
    let node: String
    let account: AccountHistory.Config?

    static let shared: Tokens = {
        guard let url = Bundle.main.url(forResource: "Workbench", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let tokens = try? JSONDecoder().decode(Tokens.self, from: data)
        else { fatalError("Rebuild Voice to export the Workbench theme.") }
        return tokens
    }()

    static func color(_ name: String, _ scheme: ColorScheme) -> Color {
        let palette = scheme == .dark ? shared.dark : shared.light
        guard let rgba = palette[name], rgba.count == 4 else { return .primary }
        return Color(.sRGB, red: rgba[0], green: rgba[1], blue: rgba[2], opacity: rgba[3])
    }
}

extension Font {
    static func workbench(_ step: String, strong: Bool = false) -> Font {
        workbench(Tokens.shared.type[step] ?? 14, strong: strong)
    }

    static func workbench(_ size: CGFloat, strong: Bool = false) -> Font {
        let face = Tokens.shared.family.replacingOccurrences(of: " ", with: "") + (strong ? "-Medium" : "-Regular")
        guard let font = NSFont(name: face, size: size) else {
            return .system(size: size, weight: strong ? .medium : .regular)
        }
        return Font(font)
    }
}

// Use the same optical variants as the web composer, including small-size redraws.
enum Mark: String {
    case check, down = "chevron-down", close = "x", waveform

    @MainActor private static var images = [String: NSImage]()

    @MainActor func icon(_ size: CGFloat, stroke: CGFloat = 1) -> some View {
        let key = "\(rawValue)-\(size)-\(stroke)"
        let grid = min(20, Int(size))
        if Self.images[key] == nil, let drawing = Tokens.shared.drawings[rawValue]?[String(grid)] {
            let svg = """
            <svg xmlns="http://www.w3.org/2000/svg" width="\(size)" height="\(size)"
                 viewBox="0 0 \(drawing.grid) \(drawing.grid)" fill="none" stroke="black"
                 stroke-width="\(stroke * CGFloat(drawing.grid) / size)" stroke-linejoin="round" stroke-linecap="round">
              <path d="\(drawing.path)"/>
            </svg>
            """
            Self.images[key] = NSImage(data: Data(svg.utf8))
        }
        return Image(nsImage: Self.images[key] ?? NSImage()).renderingMode(.template)
            .frame(width: size, height: size)
    }
}

struct Action: View {
    let title: String
    let solid: Bool
    let mark: Mark?
    let radius: Double?
    let run: () -> Void
    @AppStorage("size") private var size = 1
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.isEnabled) private var enabled
    @State private var hover = false

    init(_ title: String, solid: Bool = false, mark: Mark? = nil, radius: Double? = nil,
         _ run: @escaping () -> Void) {
        self.title = title
        self.solid = solid
        self.mark = mark
        self.radius = radius
        self.run = run
    }

    var body: some View {
        Button(action: run) {
            if let mark { mark.icon(Tokens.shared.controls[min(2, max(0, size))].icon) } else { Text(title).lineLimit(1).fixedSize() }
        }
        .buttonStyle(Style(solid: solid, icon: mark != nil, size: size,
                           hover: hover, scheme: scheme, reduced: reduced, radius: radius))
        .opacity(enabled ? 1 : 0.45)
        .onHover { hover = $0 }
        .accessibilityLabel(title)
        .help(title)
    }

    struct Style: ButtonStyle {
        let solid: Bool
        let icon: Bool
        let size: Int
        let hover: Bool
        let scheme: ColorScheme
        let reduced: Bool
        let radius: Double?

        func makeBody(configuration: Configuration) -> some View {
            let recipe = Tokens.shared.controls[min(2, max(0, size))]
            let overlay = (solid ? "opposite-" : "overlay-") + (configuration.isPressed ? "pressed" : "hover")
            configuration.label
                .font(.workbench(recipe.label))
                .foregroundStyle(Tokens.color(solid ? "text-inverted" : "text-normal", scheme))
                .padding(.horizontal, icon ? 0 : recipe.padding)
                .frame(width: icon ? recipe.height : nil, height: recipe.height)
                .background(Tokens.color(overlay, scheme).opacity(hover || configuration.isPressed ? 1 : 0))
                .background(solid ? Tokens.color("bg-inverted", scheme) : .clear)
                .clipShape(RoundedRectangle(cornerRadius: radius ?? recipe.radius))
                .overlay(RoundedRectangle(cornerRadius: radius ?? recipe.radius).strokeBorder(
                    solid ? .clear : Tokens.color("border-subtle", scheme)))
                .scaleEffect(configuration.isPressed && !reduced ? Tokens.shared.press : 1)
                .animation(reduced ? nil : .easeOut(duration: Tokens.shared.duration), value: configuration.isPressed)
                .frame(minWidth: icon ? recipe.height + (radius == nil ? PanelLayout.gap : 0) : 40,
                       minHeight: icon ? recipe.height + (radius == nil ? 2 * PanelLayout.gap : 0) : 40)
                .contentShape(Rectangle())
        }
    }
}

extension Voice {
    var scheme: ColorScheme? {
        switch appearance {
        case "light": .light
        case "dark": .dark
        default: nil
        }
    }
}

private extension View {
    func panelBackground(_ scheme: ColorScheme) -> some View {
        background(Tokens.color("bg-neutral", scheme))
            .overlay(Rectangle().strokeBorder(Tokens.color("border-normal", scheme)).allowsHitTesting(false))
    }

    func dragArea(_ hint: String = "Drag to move Voice") -> some View {
        frame(maxWidth: .infinity, maxHeight: .infinity)
            .contentShape(Rectangle())
            .gesture(WindowDragGesture())
            .help(hint)
    }
}

struct VoicePanel: View {
    struct Simulation {
        let stop: () -> Void
        let cancel: () -> Void
        let closed: () -> Void
    }

    let simulation: Simulation?
    @ObservedObject var voice: Voice
    let samples: () -> [Double]
    let live: Bool
    var preview: PanelReveal.Run?
    var sampleWord: String
    var processing = false

    init(voice: Voice, live: Bool = false, preview: PanelReveal.Run? = nil,
         processing: Bool = false, sampleWord: String = "", simulation: Simulation? = nil,
         samples: (() -> [Double])? = nil) {
        self.simulation = simulation
        self.voice = voice
        self.live = live
        self.preview = preview
        self.sampleWord = sampleWord
        self.processing = processing
        self.samples = samples ?? { preview == nil ? voice.levels : [] }
    }
    @Environment(\.colorScheme) private var system

    private var scheme: ColorScheme { preview == nil ? (voice.scheme ?? system) : system }
    private var quiet: Color { Tokens.color("text-subtle", scheme) }

    var body: some View {
        let state = voice.closing ?? voice.state
        Group {
            if let preview {
                face(working: processing, preview: true)
                    .modifier(PanelReveal(style: voice.widget, run: preview, finished: simulation?.closed ?? {}))
                    .allowsHitTesting(simulation != nil && preview != .exit)
                    .accessibilityHidden(simulation == nil)
            } else if state == .recording || state == .working {
                face(working: state == .working)
                    .modifier(PanelReveal(style: voice.widget, run: live ? (voice.closing == nil ? .enter : .exit) : .still,
                                          finished: voice.finishClosing))
            } else if voice.state != .idle || !voice.message.isEmpty {
                result
                    .modifier(PanelReveal(style: voice.widget, run: .still))
            }
        }
        .environment(\.colorScheme, scheme)
    }

    private func face(working: Bool, preview: Bool = false) -> some View {
        let display = preview ? voice.widget.display : voice.panelDisplay
        let frame = display.frame
        let buttonRadius = frame.buttonRadius
        let edges = frame.insets
        return HStack(spacing: 0) {
            if frame.showsTimer {
                TimelineView(.periodic(from: .now, by: 1)) { _ in
                    let time = preview ? 12 : voice.elapsed
                    DisplayText(word: String(format: "%d:%02d", time / 60, time % 60), type: display.timer)
                        .frame(width: display.timer.timerWidth - 4, height: 22)
                        .foregroundStyle(quiet)
                        .accessibilityLabel("Elapsed time")
                        .accessibilityValue("\(time) seconds")
                }
                .padding(.trailing, frame.beforeDisplay)
            }
            let meter = Waveform(style: voice.widget, samples: samples, working: working,
                                 clip: { !preview && !working ? voice.widgetClip : nil }, demo: preview,
                                 word: working ? "" : preview ? sampleWord : voice.caption)
            if preview { meter.frame(maxWidth: .infinity, maxHeight: .infinity) }
            else if !working, let mic = voice.activeMic {
                meter.dragArea("\(mic)\n\(voice.stopHint)")
                    .accessibilityHint("\(mic). \(voice.stopHint)")
            } else { meter.dragArea() }
            if frame.showsActions {
                Action(working ? (!preview && voice.forReview ? "Cancel review" : "Cancel transcription") : "Discard recording",
                       mark: .close, radius: buttonRadius) {
                    if preview { simulation?.cancel() } else { voice.cancel() }
                }
                .padding(.leading, frame.afterDisplay)
                Action(preview ? "Stop sample" : voice.forReview ? "Stop and review" : voice.sendOnStop ? "Stop and send to Groq" : "Stop recording",
                       solid: true, mark: .check, radius: buttonRadius) {
                    if preview { simulation?.stop() } else { voice.stop() }
                }
                    .disabled(working)
                    .padding(.leading, frame.spacing)
            }
        }
        .padding(EdgeInsets(top: edges.top, leading: edges.left, bottom: edges.bottom, trailing: edges.right))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Tokens.color("bg-neutral", scheme))
    }

    private var result: some View {
        VStack(spacing: 0) {
            if !voice.message.isEmpty {
                Text(voice.message).font(.workbench("sm"))
                    .foregroundStyle(quiet).multilineTextAlignment(.center)
                    .padding(.horizontal, 8).padding(.top, 6).dragArea()
            }
            HStack(spacing: 0) {
                switch voice.state {
                case .idle:
                    if voice.inputIssue {
                        Action("Choose microphone") { voice.chooseInput() }
                    }
                    Spacer()
                    Action("Dismiss", mark: .close) { voice.cancel() }
                case .recording, .working:
                    EmptyView()
                case .ready, .failed:
                    Action("Discard", mark: .close) { voice.cancel() }
                    Text("Groq").dragArea()
                    Action(voice.state == .ready ? "Transcribe" : "Retry", solid: true) { voice.transcribe() }
                        .padding(.trailing, 8)
                case .permission:
                    if voice.message.isEmpty { Text("Microphone access").dragArea() }
                    Action("Cancel", mark: .close) { voice.cancel() }
                }
            }.frame(maxHeight: 40)
        }
        .font(.workbench("sm"))
        .padding(.horizontal, 4)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .foregroundStyle(Tokens.color("text-normal", scheme))
        .background(Tokens.color("bg-neutral", scheme))
    }
}

struct Choices<Value: Hashable>: View {
    let label: String
    @Binding var value: Value
    let options: [(Value, String)]
    @Environment(\.colorScheme) private var scheme
    @Environment(\.pixelLength) private var pixelLength

    init(_ label: String, _ value: Binding<Value>, _ options: [(Value, String)]) {
        self.label = label
        self._value = value
        self.options = options
    }

    @State private var hover: Value?
    @FocusState private var focused: Value?

    var body: some View {
        let tabs = Tokens.shared.tabs
        let line = Tokens.shared.line
        let navigation = label.isEmpty
        HStack {
            if !navigation { Text(label); Spacer() }
            HStack(spacing: navigation ? line.gap : tabs.gap) {
                ForEach(options, id: \.0) { item, name in
                    let active = item == value
                    let ink = active ? tabs.roles.active : tabs.roles.label
                    Button {
                        value = item
                    } label: {
                        Text(name)
                            .font(.workbench(navigation ? line.labelSize : tabs.labelSize))
                            .foregroundStyle(Tokens.color(ink, scheme))
                            .padding(.horizontal, navigation ? line.padding : tabs.padding)
                            .frame(height: navigation ? line.height : tabs.height)
                            .background(active && !navigation ? Tokens.color(tabs.roles.selection, scheme) : .clear)
                            .overlay(alignment: .bottom) {
                                if active && navigation {
                                    Tokens.color("text-normal", scheme).frame(height: line.thickness)
                                }
                            }
                            .overlay(Tokens.color("overlay-hover", scheme).opacity(hover == item ? 1 : 0))
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .onHover { hover = $0 ? item : nil }
                    .focused($focused, equals: item)
                    .accessibilityAddTraits(active ? .isSelected : [])
                }
            }
            .padding(navigation ? 0 : tabs.inset)
            .background(navigation ? .clear : Tokens.color(tabs.roles.track, scheme),
                        in: RoundedRectangle(cornerRadius: tabs.radius))
            .onMoveCommand { direction in
                guard let index = options.firstIndex(where: { $0.0 == focused }),
                      direction == .left || direction == .right else { return }
                let next = (index + (direction == .left ? -1 : 1) + options.count) % options.count
                focused = options[next].0
                if navigation { value = options[next].0 }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(alignment: .bottom) {
            if navigation {
                Tokens.color("border-normal", scheme).frame(height: pixelLength)
            }
        }
    }
}

struct Preferences: View {
    static let windowSize = CGSize(width: 540, height: 540)
    @ObservedObject var voice: Voice
    @Environment(\.colorScheme) private var system
    private var scheme: ColorScheme { voice.scheme ?? system }
    private var quiet: Color { Tokens.color("text-subtle", scheme) }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 20) {
                HStack(spacing: 8) {
                    Mark.waveform.icon(20)
                    Text("Voice").font(.workbench("lg", strong: true))
                    Spacer()
                    Button("Guitar tuner") { voice.showTuner() }
                        .buttonStyle(.plain).foregroundStyle(quiet).disabled(voice.state != .idle)
                    Button("State preview") { voice.showStatePreview() }
                        .buttonStyle(.plain).foregroundStyle(quiet)
                        .help("Open State preview (⌥⌘P)")
                }
                Choices("", $voice.page, Voice.Page.allCases.map { ($0, $0.rawValue) })
            }
            switch voice.page {
            case .dictation:
                ScrollView {
                    VStack(alignment: .leading, spacing: 8) { dictation }
                }
                .scrollBounceBehavior(.basedOnSize)
            case .shortcut:
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) { shortcut }
                        .disabled(voice.state != .idle)
                }.scrollBounceBehavior(.basedOnSize)
            case .appearance: appearance
            case .widget: WidgetEditor(voice: voice)
            case .review: SpeakingReview(voice: voice, session: voice.review)
            case .history: TranscriptList(history: voice.history, account: voice.account, enabled: $voice.saveHistory)
            }
            Spacer(minLength: 0)
            rule
            HStack(spacing: 8) {
                Action("Quit Voice") { NSApp.terminate(nil) }.disabled(voice.state != .idle)
                Spacer()
                if voice.page == .review {
                    ReviewControls(voice: voice, session: voice.review)
                } else if !voice.deliveryNote.isEmpty {
                    Text(voice.deliveryNote).font(.workbench("xs")).foregroundStyle(quiet)
                    if voice.pendingCopy != nil {
                        Action("Copy") { voice.retryCopy() }
                        Action("Discard") { voice.discardCopy() }
                    }
                } else {
                    Text(voice.shortcutAvailable ? voice.shortcutLabel : "Shortcut unavailable")
                        .font(.workbench("xs")).foregroundStyle(quiet)
                }
                if voice.page != .review && voice.pendingCopy == nil {
                    Action("Record", solid: true) { voice.begin() }.disabled(voice.state != .idle || voice.capturing)
                }
            }
        }
        .font(.workbench("sm"))
        .tint(Tokens.color("bg-inverted", scheme))
        .padding(.horizontal, 24).padding(.vertical, 14)
        .frame(width: Self.windowSize.width, height: Self.windowSize.height, alignment: .topLeading)
        .foregroundStyle(Tokens.color("text-normal", scheme))
        .background(Tokens.color("bg-neutral", scheme).ignoresSafeArea())
        .environment(\.colorScheme, scheme)
        .preferredColorScheme(voice.scheme)
    }

    private var rule: some View { Tokens.color("border-normal", scheme).frame(height: 0.5) }

    @ViewBuilder private var shortcutEditor: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 8) {
                Text("Start")
                Spacer()
                Text(voice.bindingTarget == .start ? "Press keys…" : voice.shortcutLabel)
                    .font(.workbench("sm", strong: true)).padding(.horizontal, 8)
                if voice.bindingTarget == .start {
                    Action("Cancel") { voice.stopCapture() }
                } else {
                    Action("Change") { voice.startCapture() }.accessibilityLabel("Change start shortcut")
                    if voice.shortcut != nil {
                        Action("Double Option") { voice.changeShortcut(nil) }
                    }
                }
            }.disabled(voice.bindingTarget == .stop)
            HStack(spacing: 8) {
                Text("Stop")
                Spacer()
                if voice.bindingTarget == .stop {
                    Text("Press keys…")
                    Action("Cancel") { voice.stopCapture() }
                } else {
                    let title = voice.stopGesture == .same ? "Same as start" : voice.stopLabel
                    settingMenu("Stop", value: title) {
                        Button("Same as start") { voice.changeStop(.same) }
                        if voice.shortcut != nil {
                            Button("Double Option") { voice.changeStop(.doubleOption) }
                        }
                        Button("Tap Option") { voice.changeStop(.tap(.option)) }
                        Button("Tap Control") { voice.changeStop(.tap(.control)) }
                        Button("Custom shortcut…") { voice.startCapture(.stop) }
                    }
                }
            }
            .disabled(voice.bindingTarget == .start)
            if !voice.shortcutIssue.isEmpty {
                Text(voice.shortcutIssue)
            } else if voice.capturing {
                Text("Double-tap Option, or press Control or Option with a letter, number or Space. Esc cancels.")
            } else if !voice.shortcutAvailable {
                Text("This shortcut is unavailable. Choose another or click Record.")
            } else {
                Text(voice.shortcutHint).foregroundStyle(quiet)
            }
            Choices("Hold to talk", $voice.holdKey, HoldKey.allCases.map { ($0, $0.rawValue) })
                .disabled(voice.capturing)
        }
        .onDisappear { voice.stopCapture() }
    }

    @ViewBuilder private var shortcut: some View {
        shortcutEditor
        Text(voice.holdKey == .off
             ? "Press Escape to cancel recording or transcription."
             : "Hold \(voice.holdKey.rawValue) to talk. Release to stop. Press Escape to cancel recording or transcription.")
            .foregroundStyle(quiet)
        rule
        sound("Start sound", selection: $voice.startSound)
        sound("Stop or cancel sound", selection: $voice.endSound)
        HStack {
            Text("Volume")
            Spacer()
            WorkbenchSlider("Sound volume", $voice.soundVolume, 0.05...1, 0.05)
                .frame(width: 156)
            Text(voice.soundVolume, format: .percent.precision(.fractionLength(0)))
                .monospacedDigit().frame(width: 46).foregroundStyle(quiet)
        }.disabled(voice.startSound == "Off" && voice.endSound == "Off")
    }

    private func sound(_ title: String, selection: Binding<String>) -> some View {
        HStack(spacing: 8) {
            Text(title)
            Spacer()
            Menu {
                ForEach(Voice.sounds, id: \.self) { name in
                    Button {
                        selection.wrappedValue = name
                        voice.playSound(name)
                    } label: {
                        if name == selection.wrappedValue {
                            Label { Text(name) } icon: { Mark.check.icon(16) }
                        } else {
                            Text(name)
                        }
                    }
                }
            } label: {
                Text(selection.wrappedValue)
            }
            .menuStyle(.borderlessButton)
            .menuIndicator(.hidden)
            .frame(width: 136, height: Tokens.shared.controls[1].height)
            .overlay {
                // AppKit replaces a custom menu label. Draw the Workbench field above the trigger.
                HStack {
                    Text(selection.wrappedValue).font(.workbench("sm"))
                    Spacer()
                    Mark.down.icon(14)
                }
                .padding(.horizontal, 8)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Tokens.color("bg-neutral", scheme))
                .overlay(Rectangle().strokeBorder(Tokens.color("border-normal", scheme)))
                .allowsHitTesting(false)
                .accessibilityHidden(true)
            }
            .accessibilityLabel(title)
            .accessibilityValue(selection.wrappedValue)
            Action("Preview") { voice.playSound(selection.wrappedValue) }
                .disabled(selection.wrappedValue == "Off")
                .accessibilityLabel("Preview " + title.lowercased())
        }
    }

    @ViewBuilder private var dictation: some View {
        // Keep the field editor alive when Voice is dictating into Vocabulary.
        Group { dictationSettings }.disabled(voice.state != .idle)
        VStack(alignment: .leading, spacing: 7) {
            Text("Vocabulary")
            TextField("Names and spelling hints", text: $voice.words)
                .fieldSurface(scheme)
                .onChange(of: voice.words) { _, value in
                    if value.count > 320 { voice.words = String(value.prefix(320)) }
                }
        }
        Group { transcriptionSettings }.disabled(voice.state != .idle)
    }

    @ViewBuilder private var dictationSettings: some View {
        shortcutEditor
        rule
        inputSettings
        rule
        Choices("After transcription", $voice.insertOnSuccess, [(true, "Paste and copy"), (false, "Copy only")])
        if voice.insertOnSuccess && !voice.insertionAllowed {
            HStack(spacing: 12) {
                Text("Allow Workbench Voice in Accessibility to paste automatically. Until then, press ⌘V.")
                    .foregroundStyle(quiet).fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
                Action("Request access") { voice.requestInsertionAccess() }
            }
        } else {
            Text(voice.insertOnSuccess
                 ? "Keep the same field in focus until your text appears. Select text before dictating to replace it."
                 : "Voice copies each transcript to the clipboard. Press ⌘V to paste.")
                .foregroundStyle(quiet).fixedSize(horizontal: false, vertical: true)
        }
        rule
        Choices("Groq model", $voice.model, [("large", "Whisper Large V3"), ("turbo", "Turbo")])
        Choices("Language", $voice.language, [("", "Auto"), ("en", "English"), ("hi", "Hindi"), ("mr", "Marathi")])
    }

    private func settingMenu(_ title: String, value: String, @ViewBuilder items: () -> some View) -> some View {
        Menu(content: items) { Text(value) }
            .menuStyle(.borderlessButton).menuIndicator(.hidden)
            .frame(width: 238, height: Tokens.shared.controls[1].height)
            .overlay {
                HStack {
                    Text(value).lineLimit(1).truncationMode(.middle)
                    Spacer()
                    Mark.down.icon(14)
                }.padding(.horizontal, 8)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .panelBackground(scheme).allowsHitTesting(false).accessibilityHidden(true)
            }
            .accessibilityLabel(title).accessibilityValue(value)
    }

    private var inputSettings: some View {
        VStack(alignment: .leading, spacing: 8) {
            inputMenu("Microphone", selection: $voice.preferredMic, backup: false)
            inputMenu("Backup microphone", selection: $voice.backupMic, backup: true)
            Group {
                if let mic = voice.route.first {
                    Text("Next recording: \(mic.name)").lineLimit(2)
                } else {
                    Text(voice.lidClosed ? "The lid is closed. Choose an external microphone"
                                         : "Choose a connected microphone to record")
                }
                if voice.backupMic.isEmpty {
                    Text("Choose a backup to use it automatically if the first mic can’t start")
                }
            }.font(.workbench("sm")).foregroundStyle(quiet).fixedSize(horizontal: false, vertical: true)
        }
        .onAppear { voice.refreshInputs() }
        .onReceive(NotificationCenter.default.publisher(for: AVCaptureDevice.wasConnectedNotification)) { _ in voice.refreshInputs() }
        .onReceive(NotificationCenter.default.publisher(for: AVCaptureDevice.wasDisconnectedNotification)) { _ in voice.refreshInputs() }
    }

    private func inputMenu(_ title: String, selection: Binding<String>, backup: Bool) -> some View {
        let empty = backup ? "Off" : "System default"
        let selected = voice.microphones.first { $0.id == selection.wrappedValue }
        let name = selection.wrappedValue.isEmpty ? empty : selected?.name ?? "Disconnected"
        return HStack {
            Text(title)
            Spacer()
            settingMenu(title, value: name) {
                Button(empty) { selection.wrappedValue = "" }
                ForEach(voice.microphones) { mic in
                    Button(mic.name) { selection.wrappedValue = mic.id }
                        .disabled(backup && mic.id == voice.preferredMic)
                }
            }
        }
    }

    @ViewBuilder private var transcriptionSettings: some View {
        Choices("Send audio to Groq", $voice.sendOnStop, [(false, "Ask first"), (true, "On stop")])
        Text(voice.sendOnStop
             ? "Stopping uploads the clip and vocabulary. Press Esc while recording to discard."
             : "Only Transcribe or Retry sends your audio and vocabulary to Groq. Discard first to keep them on this Mac.")
            .font(.workbench("sm")).foregroundStyle(quiet).fixedSize(horizontal: false, vertical: true)
        Choices("Clean up", $voice.cleanup, [("off", "Off"), ("fillers", "Fillers only"), ("smart", "Smart")])
        Text(voice.cleanup == "smart"
             ? "Voice removes fillers and repeated starts on your Mac. For other edits, it sends the transcript to Groq."
             : voice.cleanup == "fillers" ? "Voice removes hesitations like “um” and “uh” on your Mac."
             : "Keep the words exactly as Groq transcribes them.")
            .foregroundStyle(quiet).fixedSize(horizontal: false, vertical: true)
    }

    @ViewBuilder private var appearance: some View {
        Choices("Appearance", $voice.appearance, [("system", "System"), ("light", "Light"), ("dark", "Dark")])
        Choices("Control size", $voice.size, Tokens.shared.controls.enumerated().map { ($0, "\(Int($1.height)) pt") })
            .onChange(of: voice.size) { voice.resizePanel() }
        Choices("Widget position", $voice.placement, [("top", "Top"), ("bottom", "Bottom")])
            .onChange(of: voice.placement) { voice.resizePanel(reset: true) }
        Text("Drag the waveform to move it. Reopen Voice from the Dock or menu bar.")
            .font(.workbench("sm")).foregroundStyle(quiet)
    }
}

extension View {
    func fieldSurface(_ scheme: ColorScheme) -> some View {
        textFieldStyle(.plain).font(.workbench("sm")).padding(.horizontal, 8)
            .frame(height: Tokens.shared.controls[1].height)
            .overlay(Rectangle().strokeBorder(Tokens.color("border-normal", scheme)).allowsHitTesting(false))
    }
}

private struct TranscriptList: View {
    @ObservedObject var history: History
    @ObservedObject var account: AccountHistory
    @Binding var enabled: Bool
    @State private var cloud = false
    @Environment(\.colorScheme) private var scheme
    @State private var search = ""
    @State private var copied: UUID?
    @State private var clearing = false
    private var quiet: Color { Tokens.color("text-subtle", scheme) }
    private var entries: [History.Entry] { cloud ? account.rows : history.entries }
    private var matches: [History.Entry] {
        search.isEmpty ? entries : entries.filter { $0.text.localizedCaseInsensitiveContains(search) }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Choices("History", $cloud, [(false, "This Mac"), (true, "Account")])
                .onChange(of: cloud) { search = ""; copied = nil }
            if cloud {
                if let email = account.email {
                    HStack {
                        Text(email).lineLimit(1).truncationMode(.middle)
                        Spacer()
                        Action("Refresh") { account.reload() }.disabled(account.busy)
                        Action("Sign out") { account.signOut(); search = ""; copied = nil }
                    }
                    Choices("Save to account", $account.enabled, [(false, "Off"), (true, "On")])
                    Text("Saves future transcripts and times to Supabase for this session. Audio and existing local history stay out of account history.")
                        .font(.workbench("xs")).foregroundStyle(quiet)
                } else {
                    Text("Sign in to see your transcripts on another Mac. Choose what to save after you sign in.")
                        .foregroundStyle(quiet).fixedSize(horizontal: false, vertical: true)
                    Action(account.busy ? "Signing in…" : "Sign in with Google", solid: true) { account.signIn() }
                        .disabled(account.busy)
                }
            } else {
                Choices("Save transcripts on this Mac", $enabled, [(false, "Off"), (true, "On")])
                Text("Saves text and time, including automatic inserts. No audio. Turning this off keeps existing entries.")
                    .foregroundStyle(quiet)
                if account.enabled { Text("Account saving is also on").foregroundStyle(quiet) }
            }
            if let issue = cloud ? account.issue : history.issue { Text(issue).font(.workbench("sm", strong: true)) }
            if cloud && account.email == nil {
                Spacer()
            } else if entries.isEmpty {
                Text(cloud ? (account.busy ? "Loading…" : "No transcripts in this account") :
                     enabled ? "No saved transcripts" : "Turn on history above to save future transcripts on this Mac")
                    .foregroundStyle(quiet)
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                HStack(spacing: 8) {
                    TextField("Search transcripts", text: $search).fieldSurface(scheme)
                    Action("Clear all") { clearing = true }.disabled(cloud && account.busy)
                }
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 12) {
                        if matches.isEmpty {
                            Text(search.count <= 48
                                 ? "Couldn't find \"\(search)\". Try searching for a word you remember"
                                 : "Couldn't find a match. Try searching for a word you remember")
                                .foregroundStyle(quiet)
                        }
                        ForEach(matches) { entry in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(entry.text).textSelection(.enabled).lineSpacing(2)
                                HStack(spacing: 6) {
                                    Text(entry.date, format: .dateTime.day().month().year().hour().minute())
                                        .font(.workbench("xs")).foregroundStyle(quiet)
                                    Spacer()
                                    Action(copied == entry.id ? "Copied" : "Copy") {
                                        if Voice.copy(entry.text, to: .general) { copied = entry.id }
                                    }
                                    Action("Delete") {
                                        if cloud { account.delete(entry.id) } else { history.delete(entry.id) }
                                    }.disabled(cloud && account.busy)
                                }
                                Tokens.color("border-normal", scheme).frame(height: 0.5)
                            }
                        }
                    }.padding(.trailing, 10)
                }
            }
        }
        .onAppear { history.load() }
        .alert(cloud ? "Delete all transcripts in this account?" : "Delete all transcripts on this Mac?", isPresented: $clearing) {
            Button("Cancel", role: .cancel) {}
            Button("Delete all", role: .destructive) {
                if cloud { account.delete(nil) } else { history.clear() }
            }
        } message: { Text("This includes entries outside your search. This can’t be undone.") }
    }
}
