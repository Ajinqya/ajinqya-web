import SwiftUI

// Only the mask and outline change size. Actions always keep their hit areas.
struct PanelReveal: ViewModifier {
    enum Run: Equatable { case still, enter, exit, replay(Int) }
    let style: WidgetStyle
    let run: Run
    var finished: () -> Void = {}
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduced
    @State private var dot = 0.0
    @State private var line = 0.0
    @State private var rectangle = 0.0

    nonisolated static func size(_ bounds: CGSize, stroke: Double, line: Double, rectangle: Double) -> CGSize {
        CGSize(width: stroke + (bounds.width - stroke) * line,
               height: stroke + (bounds.height - stroke) * rectangle)
    }

    func body(content: Content) -> some View {
        let full = reduced || run == .still
        let height = full ? 1 : rectangle
        let colours = style.tintReveal ? style.colours(scheme) : [Tokens.color(style.revealRole, scheme)]
        GeometryReader { proxy in
            let size = Self.size(proxy.size, stroke: style.stroke, line: full ? 1 : line, rectangle: height)
            let shape = RoundedRectangle(cornerRadius: (1 - height) * style.stroke / 2
                                         + height * style.display.frame.radius, style: .continuous)
            content
                .frame(width: proxy.size.width, height: proxy.size.height)
                .mask(shape.frame(width: size.width, height: size.height))
                .overlay {
                    ZStack {
                        if style.border > 0 {
                            shape.strokeBorder(LinearGradient(colors: style.borderColours(scheme),
                                                             startPoint: .leading, endPoint: .trailing),
                                               lineWidth: style.border)
                        }
                        shape.strokeBorder(LinearGradient(colors: colours, startPoint: .leading, endPoint: .trailing),
                                           lineWidth: style.stroke / 2)
                            .opacity(1 - height)
                    }
                    .frame(width: size.width, height: size.height)
                    .allowsHitTesting(false)
                }
                .opacity(full ? 1 : dot)
        }
        .task(id: run) {
            guard !reduced else { if run == .exit { finished() }; return }
            do {
                switch run {
                case .still:
                    // A pinned preview can start its exit from this full frame.
                    dot = 1; line = 1; rectangle = 1
                case .enter: try await play(style.entry, entering: true)
                case .exit:
                    try await play(style.exit, entering: false)
                    finished()
                case .replay:
                    dot = 0; line = 0; rectangle = 0
                    try await play(style.entry, entering: true)
                    try await Task.sleep(for: .milliseconds(700))
                    try await play(style.exit, entering: false)
                    try await Task.sleep(for: .milliseconds(250))
                    dot = 1; line = 1; rectangle = 1
                }
            } catch is CancellationError {
                // A new trigger takes over the presentation in place.
            } catch { if run == .exit { finished() } }
        }
    }

    private func play(_ motion: WidgetStyle.Motion, entering: Bool) async throws {
        func step(_ stage: WidgetStyle.Stage, _ value: Binding<Double>) async throws {
            try Task.checkCancellation()
            let goal = entering ? 1.0 : 0.0
            guard value.wrappedValue != goal else { return }
            let duration = stage.ms / 1000 / style.speed.rawValue
            let c = stage.curve
            withAnimation(duration == 0 ? nil : .timingCurve(c.x1, c.y1, c.x2, c.y2, duration: duration)) {
                value.wrappedValue = goal
            }
            try await Task.sleep(for: .seconds(duration))
        }
        if entering {
            try await step(motion.dot, $dot)
            try await step(motion.line, $line)
            try await step(motion.rectangle, $rectangle)
        } else {
            try await step(motion.rectangle, $rectangle)
            try await step(motion.line, $line)
            try await step(motion.dot, $dot)
        }
    }
}

// Interpolate the whole meter together between 40 ms microphone samples.
private struct Levels: VectorArithmetic {
    var values = SIMD32<Double>.zero
    static let zero = Self()
    static func + (a: Self, b: Self) -> Self { Self(values: a.values + b.values) }
    static func - (a: Self, b: Self) -> Self { Self(values: a.values - b.values) }
    mutating func scale(by rhs: Double) { values *= rhs }
    var magnitudeSquared: Double { (values * values).sum() }
}

private struct Signal: Shape {
    var levels: Levels
    let trace: WidgetStyle.Trace
    let thickness: Double
    let recipe: WidgetStyle.SignalRecipe
    var animatableData: Levels {
        get { levels }
        set { levels = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let columns = min(64, max(8, Int(recipe.columns)))
        let gap = rect.width / Double(columns)
        let half = min(thickness, gap) / 2
        let mid = rect.midY
        var path = Path()
        var points: [CGPoint] = []
        let strands = trace == .braid ? 3 : 1
        for strand in 0..<strands {
            points.removeAll(keepingCapacity: true)
            for index in 0..<columns {
                let t = Double(index) / Double(columns - 1)
                let x = gap * (Double(index) + 0.5)
                let position = 23 * t
                let base = Int(position)
                let a = levels.values[base], b = levels.values[min(23, base + 1)]
                let sample = a + (b - a) * (position - Double(base))
                let amplitude = min(1, max(0, abs(sample)))
                let radius = max(1, half) + amplitude * (rect.height / 2 - max(1, half))
                switch trace {
                case .silk, .ferro, .arc: return Path() // Drawn by ShaderMask.
                case .bars, .comet:
                    let tilt = trace == .comet ? radius * 0.48 : 0
                    path.move(to: CGPoint(x: x - tilt, y: mid + max(0.01, radius - half)))
                    path.addLine(to: CGPoint(x: x + tilt, y: mid - max(0.01, radius - half)))
                case .matrix:
                    let pitch = max(recipe.rowGap, 2 * half)
                    let rows = max(0, Int((radius - half) / pitch))
                    for row in -rows...rows {
                        let y = mid + Double(row) * pitch
                        path.addEllipse(in: CGRect(x: x - half, y: y - half, width: half * 2, height: half * 2))
                    }
                case .steps:
                    let pitch = max(2, recipe.rowGap - 0.5)
                    let count = 1 + Int(amplitude * floor((rect.height - 2) / pitch))
                    for row in 0..<count {
                        let box = CGRect(x: x - half, y: rect.maxY - 2 - Double(row) * pitch,
                                         width: half * 2, height: 2)
                        path.addRoundedRect(in: box, cornerSize: CGSize(width: recipe.rounding, height: recipe.rounding))
                    }
                case .tips:
                    for y in [mid - radius + half, mid + radius - half] {
                        path.addEllipse(in: CGRect(x: x - half, y: y - half, width: half * 2, height: half * 2))
                    }
                case .scope, .ribbon, .contour, .braid:
                    var y = sample
                    if trace == .braid {
                        let angle = (t * recipe.cycles + Double(strand) / 3) * 2 * Double.pi
                        y = amplitude * (sin(angle) * levels.values[24] - cos(angle) * levels.values[25])
                    }
                    points.append(CGPoint(x: x, y: mid + y * (rect.height / 2 - half)))
                }
            }
            if let first = points.first, let last = points.last {
                path.move(to: first)
                for (a, b) in zip(points, points.dropFirst()) {
                    let midpoint = CGPoint(x: (a.x + b.x) / 2, y: (a.y + b.y) / 2)
                    let control = CGPoint(x: midpoint.x + (a.x - midpoint.x) * recipe.bend,
                                          y: midpoint.y + (a.y - midpoint.y) * recipe.bend)
                    path.addQuadCurve(to: midpoint, control: control)
                }
                path.addLine(to: last)
            }
        }
        if trace == .ribbon || trace == .contour {
            let mirrored = path.applying(CGAffineTransform(a: 1, b: 0, c: 0, d: -1, tx: 0, ty: 2 * mid))
            path.addPath(mirrored)
        }
        if trace == .bars || trace == .comet {
            return path.strokedPath(StrokeStyle(lineWidth: 2 * half, lineCap: recipe.rounding > 0 ? .round : .square))
        }
        if points.isEmpty { return path }
        return path.strokedPath(StrokeStyle(lineWidth: thickness, lineCap: .round, lineJoin: .round))
    }
}

// Static samples share the widget renderer, without a timer per choice.
struct TracePicker: View {
    @Binding var trace: WidgetStyle.Trace
    @State private var hover: WidgetStyle.Trace?
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let r = Tokens.shared.tabs
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: r.gap), count: 3), spacing: r.gap) {
            ForEach(WidgetStyle.Trace.allCases, id: \.self) { item in
                let active = trace == item
                Button { trace = item } label: {
                    HStack(spacing: 8) {
                        Group {
                            if item.isShader {
                                let frame = ShaderFrame(trace: item, levels: Self.sample(item).values,
                                                        cycles: 1.5, thickness: 1, width: 96, height: 28)
                                Rectangle().mask { ShaderMask(frame: frame, clip: { nil }) }
                            } else {
                                Signal(levels: Self.sample(item), trace: item, thickness: 1, recipe: .init(columns: 16))
                            }
                        }.frame(width: 48, height: 14).clipped()
                        Text(item.rawValue.capitalized).font(.workbench(r.labelSize))
                        Spacer(minLength: 0)
                    }
                    .padding(.horizontal, r.padding)
                    .frame(height: r.height + 2 * r.inset)
                    .foregroundStyle(Tokens.color(active ? r.roles.active : r.roles.label, scheme))
                    .background(Tokens.color(active ? r.roles.selection : r.roles.track, scheme))
                    .overlay(Tokens.color("overlay-hover", scheme).opacity(!active && hover == item ? 1 : 0))
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .onHover { hover = $0 ? item : nil }
                .accessibilityLabel(item.rawValue.capitalized)
                .accessibilityAddTraits(active ? .isSelected : [])
            }
        }
    }

    private static func sample(_ trace: WidgetStyle.Trace) -> Levels {
        var sample = Levels()
        for i in 0..<24 {
            let t = Double(i) / 23
            let level = sin(.pi * t) * (0.7 + 0.3 * cos(t * 16))
            sample.values[i] = trace == .scope || trace == .ribbon ? sin(t * 12) * 0.9 : level
        }
        sample.values[24] = 1
        return sample
    }
}

struct Waveform: View {
    let style: WidgetStyle
    let samples: () -> [Double]
    let working: Bool
    let clip: () -> Clip?
    let demo: Bool
    let word: String
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduced

    var body: some View {
        let colours = style.colours(scheme)
        let paint = LinearGradient(colors: colours, startPoint: .leading, endPoint: .trailing)
        TimelineView(.periodic(from: .now, by: reduced ? 0.2 : 0.04)) { context in
            let input = working ? [] : samples()
            let time = context.date.timeIntervalSinceReferenceDate
            let levels = signal(input, at: time)
            Group {
                if style.trace.isShader {
                    let frame = ShaderFrame(trace: style.trace, levels: levels.values,
                                            cycles: style.signal.cycles, thickness: style.thickness,
                                            width: Int((style.display.frame.width - 8) * 2),
                                            height: Int(min(style.peak, style.display.frame.height - 2) * 2),
                                            demoPitch: demo && !working && !reduced ? 190 + 80 * sin(time * 2) : nil,
                                            pitchResponse: style.signal.pitchResponse)
                    paint.mask { ShaderMask(frame: frame, clip: clip) }
                } else {
                    Signal(levels: levels, trace: style.trace, thickness: style.thickness, recipe: style.signal)
                        .fill(paint)
                        .animation(reduced || style.response == 0 ? nil : .smooth(duration: style.response / 1000), value: levels)
                }
            }
                .mask {
                    let fade = style.signal.fade
                    let dim = Color.white.opacity(1 - fade)
                    let shades: [Color] = switch style.signal.flow {
                    case .forward: [dim, .white]
                    case .reverse: [.white, dim]
                    case .mirror: [dim, .white, dim]
                    }
                    LinearGradient(colors: shades, startPoint: .leading, endPoint: .trailing)
                }
                .shadow(color: style.glow > 0 ? colours[0].opacity(0.55) : .clear, radius: style.glow)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(working ? "Transcribing" : "Recording")
                .accessibilityValue(working ? "" : !word.isEmpty ? word : input.isEmpty ? "No microphone input" : "Microphone active")
        }
        .frame(width: style.display.frame.width - 8, height: min(style.peak, style.display.frame.height - 2))
        .modifier(GlassDisplay(word: word, colours: colours, display: style.display))
        .animation(reduced ? nil : .easeOut(duration: 0.12), value: word.isEmpty)
    }

    private func signal(_ input: [Double], at time: Double) -> Levels {
        let phase = reduced ? 0 : time.truncatingRemainder(dividingBy: style.cycle / 1000) * 1000 / style.cycle
        var output = Levels()
        let recipe = style.signal
        output.values[24] = cos(phase * 2 * .pi)
        output.values[25] = sin(phase * 2 * .pi)
        for i in 0..<24 {
            let source: Int = switch recipe.flow {
            case .forward: i
            case .reverse: 23 - i
            case .mirror: 2 * min(i, 23 - i) + 1
            }
            let index = input.count - 24 + source
            var level = 0.0
            if working {
                let x = Double(source) / 23
                let wave = (1 + cos(2 * .pi * (x - phase - 0.5))) / 2
                level = 0.08 + 0.65 * wave * wave * wave * sin(.pi * x)
            } else if input.indices.contains(index) {
                let previous = input[max(0, index - 1)]
                let next = input[min(input.count - 1, index + 1)]
                level = 0.2 * previous + 0.6 * input[index] + 0.2 * next
                // Metal draws a new mask per sample. Smooth the envelope in
                // the time domain instead of animating between bitmap frames.
                if style.trace.isShader && style.response > 0 {
                    let history = input[max(0, index - Int(style.response / 40))...index]
                    let average = history.reduce(0, +) / Double(history.count)
                    level += min(0.8, style.response / 350) * (average - level)
                }
            }
            let powered = pow(min(1, max(0, level * style.gain)), recipe.gainCurve)
            let envelope = (recipe.floor + powered * (1 - recipe.floor)) * (reduced ? 0.55 : 1)
            let carrier = sin((Double(source) / 23 * recipe.cycles - phase) * 2 * .pi)
            output.values[i] = style.trace == .ribbon || style.trace == .scope ? envelope * carrier : envelope
        }
        return output
    }
}
