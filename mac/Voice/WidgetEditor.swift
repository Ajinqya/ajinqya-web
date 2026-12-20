import AppKit
import SwiftUI
import UniformTypeIdentifiers

struct WidgetEditor: View {
    enum Section: String, CaseIterable { case motion, waveform, type, glass, frame, colour, presets }
    enum Phase: String { case dot, line, rectangle }
    enum FramePart: String, CaseIterable { case size, padding, gaps, stroke }
    enum SignalPart: String, CaseIterable { case shape, response, motion }
    @State private var framePart = FramePart.size
    @State private var signalPart = SignalPart.shape
    @State private var revealInk = false
    @ObservedObject var voice: Voice
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduced
    @State private var section: Section
    @State private var exit = false
    @State private var phase = Phase.line
    @State private var end = false
    @State private var previewScheme: ColorScheme?
    @State private var processing = false
    @State private var advanced = false
    @State private var example = true
    @State private var timer = false
    @State private var sample = "VOICE"
    @State private var play: PanelReveal.Run = .still
    @State private var replayID = 0
    @State private var name = ""
    @State private var note = ""
    @State private var error = ""
    @AppStorage("voice.widget.presets.v1") private var savedData = Data()

    init(voice: Voice, section: Section = .motion) {
        self.voice = voice
        _section = State(initialValue: section)
        _example = State(initialValue: section != .waveform)
    }

    private var theme: ColorScheme { previewScheme ?? scheme }
    private var quiet: Color { Tokens.color("text-subtle", scheme) }
    private var style: Binding<WidgetStyle> { $voice.widget }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 8) {
                VoicePanel(voice: voice, preview: play, processing: processing,
                           sampleWord: example ? sample : "", samples: Self.demo)
                    .environment(\.colorScheme, theme)
                    .frame(width: size.width, height: size.height)
                    .frame(maxWidth: .infinity)
                let layout = size.width > 300 ? AnyLayout(VStackLayout(spacing: 0)) : AnyLayout(HStackLayout(spacing: 8))
                layout {
                    Action(example ? "Hide word" : "Show word") { example.toggle() }
                        .disabled(processing).frame(width: 80)
                    Action("Replay") { replay() }.disabled(reduced)
                }
            }
            .padding(.trailing, 12)
            .frame(height: 84)
            .background(Tokens.color("bg-neutral-strong", scheme))
            .overlay(Rectangle().strokeBorder(Tokens.color("border-subtle", scheme)).allowsHitTesting(false))

            Choices("Edit", $section, Section.allCases.map { ($0, $0.rawValue.capitalized) })
                .onChange(of: section) { _, next in
                    if next == .type { processing = false; example = true }
                    if next == .waveform { example = false }
                }
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    if reduced {
                        Text("Reduce Motion is on. Voice skips the reveal and keeps the processing wave still.")
                            .foregroundStyle(quiet)
                    }
                    switch section {
                    case .motion: motion
                    case .waveform: waveform
                    case .type: typography
                    case .glass: glass
                    case .frame: frame
                    case .colour: colour
                    case .presets: presets
                    }
                }
                .padding(.trailing, 8)
                .padding(.bottom, 8)
                .id(section)
            }
            .scrollBounceBehavior(.basedOnSize)
        }
    }

    private var size: CGSize {
        PanelLayout.size(for: .recording, control: Tokens.shared.controls[min(2, max(0, voice.size))].height,
                         display: voice.widget.display)
    }

    private func replay() {
        replayID += 1
        play = .replay(replayID)
    }

    static func demo() -> [Double] {
        let time = ProcessInfo.processInfo.systemUptime
        return (0..<24).map { i in
            let t = time - Double(i) * 0.04
            let envelope = 0.48 + 0.3 * sin(t * 11)
            return max(0, envelope + 0.18 * cos(t * 36))
        }
    }

    @ViewBuilder private var motion: some View {
        Choices("Speed", style.speed, [(.quarter, "¼×"), (.half, "½×"), (.normal, "1×")])
            .onChange(of: voice.widget.speed) { if !reduced { replay() } }
        let rate = voice.widget.speed.rawValue
        Text("Opens in \(Int(voice.widget.entry.duration / rate)) ms and closes in \(Int(voice.widget.exit.duration / rate)) ms. Recording starts right away.")
            .foregroundStyle(quiet)
        adjust("Dot and line stroke", style.stroke, 1...8, 0.5, "pt")
        Action(advanced ? "Hide stage controls" : "Edit individual stages") { advanced.toggle() }
        if advanced { stages }
    }

    @ViewBuilder private var stages: some View {
        let m = exit ? style.exit : style.entry
        let stage = binding(for: m)
        Choices("Animation", $exit, [(false, "Appear"), (true, "Disappear")])
        let order: [Phase] = exit ? [.rectangle, .line, .dot] : [.dot, .line, .rectangle]
        Choices("Stage", $phase,
                order.map { ($0, $0.rawValue.capitalized) })
        adjust("Duration at 1×", stage.ms, 0...800, 5, "ms")
        Choices("Easing", stage.curve, [(.linear, "Linear"), (.inward, "In"), (.out, "Out"), (.smooth, "In out")])
        CurveEditor(curve: stage.curve)
        HStack {
            Action("Reset animation") { m.wrappedValue = exit ? .exit : .enter }
            Spacer()
            Action("Reverse other animation") {
                m.wrappedValue = (exit ? voice.widget.entry : voice.widget.exit).reversed
            }
        }
    }

    private func binding(for motion: Binding<WidgetStyle.Motion>) -> Binding<WidgetStyle.Stage> {
        switch phase {
        case .dot: motion.dot
        case .line: motion.line
        case .rectangle: motion.rectangle
        }
    }

    @ViewBuilder private var waveform: some View {
        let signal = style.signal
        let trace = voice.widget.trace
        Choices("Preview", $processing, [(false, "Recording"), (true, "Processing")])
        Choices("Signal", $signalPart, SignalPart.allCases.map { ($0, $0.rawValue.capitalized) })
        switch signalPart {
        case .shape:
            TracePicker(trace: style.trace)
            if trace.isShader {
                Text("Pitch changes the pattern. Louder sounds make it taller")
                    .foregroundStyle(quiet).fixedSize(horizontal: false, vertical: true)
                adjust("Pitch response", signal.pitchResponse, 0...2, 0.05, "×")
            } else {
                adjust("Columns", signal.columns, 8...64, 1, "")
            }
            adjust("Stroke", style.thickness, 0.5...3, 0.25, "pt")
            adjust("Peak height", style.peak, 8...(voice.widget.display.frame.height - 2), 1, "pt")
            if trace == .matrix || trace == .steps {
                adjust("Row spacing", signal.rowGap, 2.5...7, 0.25, "pt")
            }
            if trace == .bars || trace == .steps || trace == .comet {
                Choices("Ends", signal.rounding, [(0, "Square"), (1, "Round")])
            }
            if [.scope, .ribbon, .braid, .contour].contains(trace) {
                adjust("Curve softness", signal.bend, 0...1, 0.05, "")
            }
            if trace.isShader || [.scope, .ribbon, .braid].contains(trace) {
                adjust("Cycles", signal.cycles, 0.25...6, 0.05, "")
            }
            adjust("Glow", style.glow, 0...4, 0.25, "pt")
        case .response:
            adjust("Sensitivity", style.gain, 0.25...2, 0.05, "×")
            adjust("Response curve", signal.gainCurve, 0.25...3, 0.05, "×")
            adjust("Minimum level", signal.floor, 0...0.5, 0.01, "")
            adjust("Smoothing", style.response, 0...350, 5, "ms")
        case .motion:
            Choices("Direction", signal.flow, [(.forward,"Forward"), (.reverse,"Reverse"), (.mirror,"Mirror")])
            adjust("Trail fade", signal.fade, 0...1, 0.05, "")
            adjust(trace.isShader ? "Cycle" : "Processing cycle", style.cycle, 400...3000, 50, "ms")
        }
        Action("Reset waveform") {
            let base = WidgetStyle()
            voice.widget.signal = base.signal
            voice.widget.trace = base.trace
            voice.widget.thickness = base.thickness
            voice.widget.peak = base.peak
            voice.widget.gain = base.gain
            voice.widget.response = base.response
            voice.widget.cycle = base.cycle
            voice.widget.glow = base.glow
        }
        Group {
            Choices("Live words", $voice.liveWords, [(true, "On"), (false, "Off")])
            Text("With an English speech model on your Mac, Auto and English show a live preview. Groq transcribes the recording when you send it.")
                .foregroundStyle(quiet).fixedSize(horizontal: false, vertical: true)
        }
    }

    @ViewBuilder private var typography: some View {
        let timer = self.timer && voice.widget.display.frame.showsTimer
        let type = timer ? style.display.timer : style.display.lettering
        if voice.widget.display.frame.showsTimer {
            Choices("Edit type", self.$timer, [(false, "Words"), (true, "Timer")])
        }
        adjustment("Horizontal offset", type.offset.x)
        adjustment("Vertical offset", type.offset.y)
        if !timer {
            Choices("Display", style.display.words, WidgetStyle.Words.allCases.map { ($0, $0.rawValue.capitalized) })
        }
        Choices("Font", type.face, WidgetStyle.Face.allCases.map { ($0, $0.rawValue.capitalized) })
        if type.wrappedValue.face == .mac { fontPicker(type.family) }
        Choices("Weight", type.weight, WidgetStyle.Weight.allCases.map { ($0, $0.rawValue.capitalized) })
        adjust("Font size", type.size, 8...(timer ? 18 : 26), 0.5, "pt")
        adjust("Horizontal scale", type.scale, 0.65...1.4, 0.05, "×")
        adjust("Letter spacing", type.spacing, -0.75...3, 0.25, "pt")
        if !timer {
            if voice.widget.display.words != .cutout {
                adjust("Word glow", style.display.bloom, 0...5, 0.25, "pt")
            }
            Choices("Sample", $sample, [("HI", "Hi"), ("VOICE", "Voice"), ("WORKBENCH", "Workbench"),
                                         ("TRANSCRIPTION", "Transcription")])
                .onChange(of: sample) { example = true }
            if !voice.liveWords {
                Text("Samples only. Turn on Live words in Waveform to see words while recording.").foregroundStyle(quiet)
            }
        }
        Action(timer ? "Reset timer" : "Reset words") {
            let defaults = WidgetStyle.Display()
            if timer { voice.widget.display.timer = defaults.timer }
            else {
                voice.widget.display.lettering = defaults.lettering
                voice.widget.display.words = defaults.words
                voice.widget.display.bloom = defaults.bloom
            }
        }
    }

    private static let families = NSFontManager.shared.availableFontFamilies.sorted()

    private func fontPicker(_ family: Binding<String>) -> some View {
        HStack {
            Text("Font family")
            Spacer()
            Menu {
                ForEach(Self.families, id: \.self) { name in
                    Button(name) { family.wrappedValue = name }
                }
            } label: { Text(family.wrappedValue) }
            .menuStyle(.borderlessButton).menuIndicator(.hidden)
            .frame(width: 230, height: Tokens.shared.controls[1].height)
            .overlay {
                HStack {
                    Text(family.wrappedValue).lineLimit(1)
                    Spacer()
                    Mark.down.icon(14)
                }
                .padding(.horizontal, 8)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Tokens.color("bg-neutral", scheme))
                .overlay(Rectangle().strokeBorder(Tokens.color("border-normal", scheme)))
                .allowsHitTesting(false).accessibilityHidden(true)
            }
            .accessibilityLabel("Font family").accessibilityValue(family.wrappedValue)
        }
    }

    @ViewBuilder private var glass: some View {
        let lens = style.display.lens
        Choices("Surface", lens.enabled, [(false, "Flat"), (true, "Glass")])
        adjust("Corner radius", lens.radius, 0...12, 0.5, "pt")
        if lens.enabled.wrappedValue {
            adjust("Reflection", lens.reflection, 0...1, 0.05, "")
                .disabled(opaque)
            if opaque { Text("Reduce Transparency hides the reflection.").foregroundStyle(quiet) }
            adjust("Rim", lens.rim, 0...1, 0.05, "")
            adjust("Inner shadow", lens.shadow, 0...1, 0.02, "")
            adjust("Shadow blur", lens.blur, 0...8, 0.5, "pt")
            adjust("Shadow offset", lens.depth, -4...4, 0.5, "pt")
        }
        Action("Reset glass") { voice.widget.display.lens = .init() }
    }

    @Environment(\.accessibilityReduceTransparency) private var opaque

    @ViewBuilder private var frame: some View {
        let box = style.display.frame
        let parts = box.wrappedValue.showsTimer || box.wrappedValue.showsActions
            ? FramePart.allCases : FramePart.allCases.filter { $0 != .gaps }
        Choices("Frame", $framePart, parts.map { ($0, $0.rawValue.capitalized) })
            .onChange(of: parts) { _, visible in
                if !visible.contains(framePart) { framePart = .size }
            }
        switch framePart {
        case .size:
            Choices("Timer", box.showsTimer, [(true, "Show"), (false, "Hide")])
            Choices("Action buttons", box.showsActions, [(true, "Show"), (false, "Hide")])
            adjust("Display width", box.width, 88...144, 2, "pt")
            adjust("Display height", box.height, 24...40, 2, "pt")
                .onChange(of: box.height.wrappedValue) { _, height in
                    if voice.widget.peak > height - 2 { voice.widget.peak = height - 2 }
                }
            adjust("Widget radius", box.radius, 0...36, 0.5, "pt")
            if box.wrappedValue.showsActions {
                Choices("Button radius", Binding(get: { box.wrappedValue.controlRadius == nil }, set: { linked in
                    box.wrappedValue.controlRadius = linked ? nil : box.wrappedValue.buttonRadius
                }), [(true, "Follow frame"), (false, "Custom")])
                if box.wrappedValue.controlRadius != nil {
                    adjust("Radius", box.buttonRadius, 0...16, 0.5, "pt")
                }
            }
        case .padding:
            Choices("Sides", Binding(get: { box.wrappedValue.edges == nil }, set: { linked in
                box.wrappedValue.edges = linked ? nil : box.wrappedValue.insets
            }), [(true, "Linked"), (false, "Individual")])
            if box.wrappedValue.edges == nil {
                adjust("All sides", box.padding, 0...16, 1, "pt")
            } else {
                adjust("Top", box.insets.top, 0...16, 1, "pt")
                adjust("Right", box.insets.right, 0...16, 1, "pt")
                adjust("Bottom", box.insets.bottom, 0...16, 1, "pt")
                adjust("Left", box.insets.left, 0...16, 1, "pt")
            }
        case .gaps:
            if box.wrappedValue.showsTimer {
                adjust("Timer to display", box.beforeDisplay, 0...16, 1, "pt")
            }
            if box.wrappedValue.showsActions {
                adjust("Display to cancel", box.afterDisplay, 0...16, 1, "pt")
                adjust("Cancel to confirm", box.spacing, 0...16, 1, "pt")
            }
        case .stroke:
            Choices("Stroke", $revealInk, [(false, "Outline"), (true, "Dot and line")])
            if revealInk {
                adjust("Thickness", style.stroke, 1...8, 0.5, "pt")
                Choices("Colour", style.tintReveal, [(false, "Token"), (true, "Match waveform")])
                if !voice.widget.tintReveal { strokePicker(style.revealRole) }
            } else {
                adjust("Thickness", style.border, 0...3, 0.5, "pt")
                Choices("Colour", box.ink, [(.token, "Token"), (.solid, "Solid"), (.waveform, "Match waveform")])
                switch box.wrappedValue.ink {
                case .token: strokePicker(box.outline)
                case .solid:
                    themePicker
                    let colour = theme == .dark ? box.darkBorder : box.lightBorder
                    colour.wrappedValue.color.frame(height: 12)
                    pigmentControls(colour)
                case .waveform: themePicker
                }
            }
        }
        HStack {
            Action("Reset frame") {
                voice.widget.display.frame = .init()
                voice.widget.border = WidgetStyle().border
                voice.widget.stroke = WidgetStyle().stroke
                voice.widget.revealToken = nil
                voice.widget.tintReveal = false
                voice.widget.peak = min(22, voice.widget.peak)
            }
            Spacer()
            Text("\(Int(size.width)) × \(Int(size.height)) pt").monospacedDigit().foregroundStyle(quiet)
        }
    }

    private func adjustment(_ title: String, _ value: Binding<Double>) -> some View {
        HStack(spacing: 8) {
            Text(title).frame(width: 144, alignment: .leading)
            Action("−") { value.wrappedValue -= 1 }.disabled(value.wrappedValue <= -8)
                .accessibilityLabel("Decrease " + title.lowercased())
            WorkbenchSlider(title, value, -8...8, 1)
            Action("+") { value.wrappedValue += 1 }.disabled(value.wrappedValue >= 8)
                .accessibilityLabel("Increase " + title.lowercased())
            Text("\(Int(value.wrappedValue)) px").monospacedDigit().frame(width: 46)
            Action("Centre") { value.wrappedValue = 0 }.disabled(value.wrappedValue == 0)
                .accessibilityLabel("Centre " + title.lowercased())
        }
    }

    @ViewBuilder private func strokePicker(_ role: Binding<String>) -> some View {
        if section == .frame {
            Choices("Preview", Binding(get: { theme }, set: { previewScheme = $0 }),
                    [(.light, "Light"), (.dark, "Dark")])
        }
        HStack {
            Text("Stroke token")
            Spacer()
            Text("Light").frame(width: 52)
            Text("Dark").frame(width: 52)
        }.foregroundStyle(quiet)
        VStack(spacing: 2) {
            ForEach(Tokens.shared.strokeRoles, id: \.self) { name in
                let selected = role.wrappedValue == name
                Button {
                    role.wrappedValue = name
                    if section == .frame && revealInk && !reduced { replay() }
                } label: {
                    HStack {
                        Mark.check.icon(14).opacity(selected ? 1 : 0)
                        Text(name)
                        Spacer()
                        ForEach([ColorScheme.light, .dark], id: \.self) { mode in
                            Tokens.color(name, mode).frame(width: 36, height: 3)
                                .frame(width: 52, height: 20).background(Tokens.color("bg-neutral", mode))
                        }
                    }
                    .padding(.leading, 8).frame(height: 28)
                    .background(selected ? Tokens.color("bg-neutral-strong", scheme) : .clear)
                    .contentShape(Rectangle())
                }.buttonStyle(.plain).accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
    }

    private var themePicker: some View {
        Choices("Preview and edit", Binding(get: { theme }, set: { previewScheme = $0 }),
                [(.light, "Light"), (.dark, "Dark")])
    }

    @ViewBuilder private func pigmentControls(_ pigment: Binding<WidgetStyle.Pigment>) -> some View {
        adjust("Lightness", pigment.lightness, 0...1, 0.01, "")
        adjust("Chroma", pigment.chroma, 0...0.4, 0.005, "")
        adjust("Hue", pigment.hue, 0...360, 1, "°")
        Text(pigment.wrappedValue.css).font(.workbench("xs")).monospacedDigit().textSelection(.enabled)
            .foregroundStyle(quiet)
    }

    @ViewBuilder private var colour: some View {
        let palette = theme == .dark ? style.dark : style.light
        let pigment = end && voice.widget.paint == .gradient ? palette.end : palette.start
        themePicker
        Choices("Waveform", style.paint, [(.graphite, "Token"), (.solid, "Solid"), (.gradient, "Gradient")])
        if voice.widget.paint != .graphite {
            LinearGradient(colors: voice.widget.colours(theme), startPoint: .leading, endPoint: .trailing)
                .frame(height: 12)
            if voice.widget.paint == .gradient {
                Choices("Colour stop", $end, [(false, "Start"), (true, "End")])
            }
            pigmentControls(pigment)
        } else {
            strokePicker(style.waveRole)
        }
    }

    private struct Preset: Identifiable, Codable {
        var id = UUID()
        let name, note: String
        let widget: WidgetStyle
        var version = 1
    }

    private var saved: [Preset] { (try? JSONDecoder().decode([Preset].self, from: savedData)) ?? [] }
    private var current: Preset {
        Preset(name: name.trimmingCharacters(in: .whitespacesAndNewlines), note: note, widget: voice.widget)
    }

    @ViewBuilder private var presets: some View {
        HStack(spacing: 6) {
            ForEach(WidgetStyle.Preset.allCases.filter { $0.shader == nil }, id: \.self) { preset in
                Action(preset.rawValue.capitalized) { voice.widget.apply(preset) }
            }
            Spacer()
            Action("Reset all") { voice.widget = WidgetStyle() }
        }
        HStack(spacing: 6) {
            ForEach(WidgetStyle.Preset.allCases.filter { $0.shader != nil }, id: \.self) { preset in
                Action(preset.rawValue.capitalized) {
                    processing = false
                    example = false
                    voice.widget.apply(preset)
                }
            }
        }
        Text("Signal presets keep your animation timings. Changes apply to the widget automatically.")
            .foregroundStyle(quiet)
        TextField("Preset name", text: $name).fieldSurface(scheme)
        TextField("Why keep this version? (optional)", text: $note).fieldSurface(scheme)
        HStack {
            Action("Save preset", solid: true) {
                save([current] + saved)
                name = ""; note = ""
            }.disabled(current.name.isEmpty)
            Action("Export JSON") { export() }
        }
        if !error.isEmpty { Text(error).foregroundStyle(quiet) }
        ForEach(saved) { item in
            HStack {
                VStack(alignment: .leading) {
                    Text(item.name).lineLimit(1)
                    if !item.note.isEmpty { Text(item.note).foregroundStyle(quiet).lineLimit(2) }
                }
                Spacer()
                Action("Use") { voice.widget = item.widget; name = item.name; note = item.note }
                Action("Remove") { save(saved.filter { $0.id != item.id }) }
            }
        }
    }

    private func save(_ presets: [Preset]) {
        do { savedData = try JSONEncoder().encode(presets); error = "" }
        catch { self.error = "Couldn't save the preset. Try again." }
    }

    private func export() {
        let panel = NSSavePanel()
        panel.allowedContentTypes = [.json]
        panel.nameFieldStringValue = "voice-widget.json"
        guard panel.runModal() == .OK, let url = panel.url else { return }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        do { try encoder.encode(current).write(to: url, options: .atomic); error = "" }
        catch { self.error = "Couldn't export this preset. Choose another location." }
    }
}

@MainActor private func adjust(_ label: String, _ value: Binding<Double>, _ range: ClosedRange<Double>,
                    _ step: Double, _ unit: String) -> some View {
    HStack(spacing: 10) {
        Text(label).frame(width: 144, alignment: .leading)
        WorkbenchSlider(label, value, range, step, hue: label == "Hue")
        WidgetNumber(label: label, value: value, range: range, step: step, unit: unit)
    }
    .frame(minHeight: 24)
}

private struct WidgetNumber: View {
    let label: String
    @Binding var value: Double
    let range: ClosedRange<Double>
    let step: Double
    let unit: String
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        HStack(spacing: 2) {
            TextField(label, value: Binding(get: { value }, set: { number in
                if number.isFinite { value = WorkbenchSlider.snap(number, in: range, step: step) }
            }), format: .number.grouping(.never).precision(.fractionLength(0...3)))
                .fieldSurface(scheme).multilineTextAlignment(.trailing).monospacedDigit()
                .accessibilityLabel(label)
            Text(unit).font(.workbench("xs")).frame(width: 20, alignment: .leading)
        }.frame(width: 92)
    }
}


private struct CurveEditor: View {
    @Binding var curve: WidgetStyle.Curve
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        HStack(spacing: 18) {
            GeometryReader { proxy in
                let w = proxy.size.width, h = proxy.size.height
                let a = CGPoint(x: 0, y: h), b = CGPoint(x: w, y: 0)
                let p = CGPoint(x: w * curve.x1, y: h * (1 - curve.y1))
                let q = CGPoint(x: w * curve.x2, y: h * (1 - curve.y2))
                Path { path in
                    path.move(to: a); path.addLine(to: p)
                    path.move(to: b); path.addLine(to: q)
                }.stroke(Tokens.color("text-subtle", scheme), lineWidth: 1)
                Path { path in
                    path.move(to: a); path.addCurve(to: b, control1: p, control2: q)
                }.stroke(Tokens.color("text-normal", scheme), lineWidth: 1.5)
                handle(p, proxy.size, $curve.x1, $curve.y1)
                handle(q, proxy.size, $curve.x2, $curve.y2)
            }
            .coordinateSpace(name: "curve")
            .background(Tokens.color("bg-neutral-strong", scheme))
            .frame(width: 124, height: 116).padding(10)
            VStack(spacing: 4) {
                coordinate("X1", $curve.x1)
                coordinate("Y1", $curve.y1)
                coordinate("X2", $curve.x2)
                coordinate("Y2", $curve.y2)
            }
        }
    }

    private func coordinate(_ label: String, _ value: Binding<Double>) -> some View {
        HStack {
            Text(label)
            WorkbenchSlider(label, value, 0...1, 0.01)
            Text(String(format: "%.2f", value.wrappedValue)).monospacedDigit().frame(width: 40)
        }.font(.workbench("xs")).frame(height: 32)
    }

    private func handle(_ point: CGPoint, _ size: CGSize, _ x: Binding<Double>, _ y: Binding<Double>) -> some View {
        Circle().fill(Tokens.color("text-normal", scheme))
            .frame(width: 10, height: 10).frame(width: 24, height: 24).contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0, coordinateSpace: .named("curve")).onChanged { drag in
                x.wrappedValue = min(1, max(0, drag.location.x / size.width))
                y.wrappedValue = min(1, max(0, 1 - drag.location.y / size.height))
            })
            .position(point)
    }
}
