import SwiftUI

// Values are independent of the widget's point size. Durations are milliseconds.
struct WidgetStyle: Codable, Equatable {
    struct Curve: Codable, Hashable {
        var x1, y1, x2, y2: Double
        static let linear = Curve(x1: 0, y1: 0, x2: 1, y2: 1)
        static let out = Curve(x1: 0.22, y1: 1, x2: 0.36, y2: 1)
        static let smooth = Curve(x1: 0.65, y1: 0, x2: 0.35, y2: 1)
        static let inward = Curve(x1: 0.64, y1: 0, x2: 0.78, y2: 0)
    }

    struct Stage: Codable, Equatable {
        var ms: Double
        var curve: Curve

        var reversed: Self {
            Stage(ms: ms, curve: Curve(x1: 1 - curve.x2, y1: 1 - curve.y2,
                                       x2: 1 - curve.x1, y2: 1 - curve.y1))
        }
    }

    struct Motion: Codable, Equatable {
        var dot, line, rectangle: Stage
        var duration: Double { dot.ms + line.ms + rectangle.ms }
        var reversed: Self { Motion(dot: dot.reversed, line: line.reversed, rectangle: rectangle.reversed) }
        static let enter = Motion(dot: Stage(ms: 40, curve: .linear),
                                  line: Stage(ms: 80, curve: .out),
                                  rectangle: Stage(ms: 120, curve: .out))
        static let exit = Motion(dot: Stage(ms: 30, curve: .linear),
                                 line: Stage(ms: 60, curve: .inward),
                                 rectangle: Stage(ms: 90, curve: .inward))
    }

    struct Pigment: Codable, Equatable {
        var lightness, chroma, hue: Double
        var css: String { String(format: "oklch(%.2f %.3f %.0f)", lightness, chroma, hue) }

        // OKLCH -> OKLab -> linear sRGB. Keep the editable values intact and
        // reduce chroma at the display boundary rather than clipping channels.
        var color: Color {
            let radians = hue * .pi / 180
            func rgb(_ c: Double) -> SIMD3<Double> {
                let a = c * cos(radians), b = c * sin(radians)
                let l = pow(lightness + 0.3963377774*a + 0.2158037573*b, 3)
                let m = pow(lightness - 0.1055613458*a - 0.0638541728*b, 3)
                let s = pow(lightness - 0.0894841775*a - 1.2914855480*b, 3)
                return SIMD3(4.0767416621*l - 3.3077115913*m + 0.2309699292*s,
                             -1.2684380046*l + 2.6097574011*m - 0.3413193965*s,
                             -0.0041960863*l - 0.7034186147*m + 1.7076147010*s)
            }
            var lo = 0.0, hi = chroma
            var result = rgb(hi)
            if result.min() < 0 || result.max() > 1 {
                for _ in 0..<10 {
                    let mid = (lo + hi) / 2
                    let sample = rgb(mid)
                    if sample.min() >= 0 && sample.max() <= 1 { lo = mid } else { hi = mid }
                }
                result = rgb(lo)
            }
            return Color(.sRGBLinear, red: result.x, green: result.y, blue: result.z)
        }
    }

    struct Palette: Codable, Equatable {
        var start, end: Pigment
    }

    enum Trace: String, Codable, CaseIterable {
        case bars, matrix, ribbon, scope, steps, tips, contour, braid, comet
        case silk, ferro, arc

        var isShader: Bool { self == .silk || self == .ferro || self == .arc }
    }
    enum Flow: String, Codable, CaseIterable { case forward, reverse, mirror }
    struct SignalRecipe: Codable, Equatable {
        var columns = 24.0
        var flow = Flow.forward
        var cycles = 2.05
        var bend = 1.0
        var floor = 0.0
        var rounding = 0.0
        var rowGap = 3.5
        var fade = 0.0
        var gainCurve = 1.0
        var pitchGain: Double?
        var pitchResponse: Double {
            get { pitchGain ?? 1 }
            set { pitchGain = newValue }
        }
    }
    private var customSignal: SignalRecipe?
    var signal: SignalRecipe {
        get { customSignal ?? SignalRecipe() }
        set { customSignal = newValue }
    }
    enum Words: String, Codable, CaseIterable { case overlay, cutout, split, solo }
    enum Face: String, Codable, CaseIterable { case pixels, dots, workbench, mono, mac }
    enum Weight: String, Codable, CaseIterable { case light, regular, bold }

    struct Lettering: Codable, Equatable {
        var face = Face.pixels
        var family = "Helvetica Neue"
        var weight = Weight.regular
        var size = 14.0
        var scale = 1.0
        var spacing = 0.0
        struct Offset: Codable, Equatable { var x = 0.0, y = 0.0 }
        var shift: Offset?
        var offset: Offset {
            get { shift ?? Offset() }
            set { shift = newValue }
        }

        // Reserve room for 10:00 so the panel never moves as the timer ticks.
        var timerWidth: Double {
            let factor = face == .pixels || face == .dots ? 4.3 : 2.9
            return min(72, max(40, ceil((size * factor + spacing * 4) * scale) + 8))
        }
    }

    struct Lens: Codable, Equatable {
        var enabled = true
        var radius = 2.0
        var reflection = 0.5
        var rim = 0.6
        var shadow = 0.18
        var blur = 2.0
        var depth = 1.0
    }

    struct Insets: Codable, Equatable { var top, right, bottom, left: Double }
    enum BorderInk: String, Codable, CaseIterable { case token, solid, waveform }
    struct Frame: Codable, Equatable {
        var width = 104.0
        var height = 24.0
        var radius = 0.0
        var padding = 4.0
        var spacing = 4.0
        var edges: Insets?
        var insets: Insets {
            get { edges ?? Insets(top: padding, right: padding, bottom: padding, left: padding) }
            set { edges = newValue }
        }
        var timerGap: Double?
        var cancelGap: Double?
        var beforeDisplay: Double {
            get { timerGap ?? 4 }
            set { timerGap = newValue }
        }
        var afterDisplay: Double {
            get { cancelGap ?? 4 }
            set { cancelGap = newValue }
        }
        var outlineRole: String?
        // Omitted by earlier presets, which always showed both.
        var hideTimer: Bool?
        var hideActions: Bool?
        var showsTimer: Bool {
            get { hideTimer != true }
            set { hideTimer = newValue ? nil : true }
        }
        var showsActions: Bool {
            get { hideActions != true }
            set { hideActions = newValue ? nil : true }
        }
        var borderSource: BorderInk?
        var ink: BorderInk {
            get { borderSource ?? .token }
            set { borderSource = newValue }
        }
        var customLight: Pigment?
        var customDark: Pigment?
        var lightBorder: Pigment {
            get { customLight ?? Pigment(lightness: 0.62, chroma: 0.12, hue: 255) }
            set { customLight = newValue }
        }
        var darkBorder: Pigment {
            get { customDark ?? Pigment(lightness: 0.78, chroma: 0.12, hue: 195) }
            set { customDark = newValue }
        }
        var outline: String {
            get { outlineRole ?? "border-normal" }
            set { outlineRole = newValue }
        }
        var controlRadius: Double?
        var buttonRadius: Double {
            get { controlRadius ?? max(0, radius - insets.right) }
            set { controlRadius = newValue }
        }
    }

    struct Display: Codable, Equatable {
        var words = Words.overlay
        var lettering = Lettering()
        var timer = Lettering(face: .workbench, size: 11)
        var lens = Lens()
        var frame = Frame()
        var bloom = 2.0
    }

    // Older presets keep their original custom colours and motion.
    private var displaySettings: Display?
    var display: Display {
        get { displaySettings ?? Display() }
        set { displaySettings = newValue }
    }
    enum Paint: String, Codable { case graphite, solid, gradient }
    enum Preset: String, CaseIterable {
        case graphite, ion, ember, tide, silk, ferro, arc
        var shader: Trace? {
            switch self {
            case .silk: .silk
            case .ferro: .ferro
            case .arc: .arc
            default: nil
            }
        }
    }

    var entry = Motion.enter
    var exit = Motion.exit
    // Presets saved before speed was adjustable have no rate.
    enum Rate: Double, Codable { case quarter = 0.25, half = 0.5, normal = 1 }
    private var rate: Rate?
    var speed: Rate {
        get { rate ?? .quarter }
        set { rate = newValue }
    }
    var stroke = 2.0
    var border = 1.0
    var tintReveal = false
    var revealToken: String?
    var waveToken: String?
    var revealRole: String {
        get { revealToken ?? "text-normal" }
        set { revealToken = newValue }
    }
    var waveRole: String {
        get { waveToken ?? "text-normal" }
        set { waveToken = newValue }
    }
    var trace = Trace.bars
    var thickness = 1.0
    var peak = 22.0
    var gain = 1.0
    var response = 150.0
    var cycle = 1200.0
    var glow = 0.0
    var paint = Paint.graphite
    var light = Palette(start: Pigment(lightness: 0.46, chroma: 0.15, hue: 215),
                        end: Pigment(lightness: 0.49, chroma: 0.24, hue: 305))
    var dark = Palette(start: Pigment(lightness: 0.87, chroma: 0.15, hue: 192),
                       end: Pigment(lightness: 0.72, chroma: 0.20, hue: 310))

    mutating func apply(_ preset: Preset) {
        // Signal presets leave the user's reveal timing and geometry alone.
        let base = Self()
        signal = base.signal
        waveToken = nil
        light = base.light
        dark = base.dark
        paint = preset == .graphite ? .graphite : .gradient
        trace = .bars
        glow = 0
        thickness = 1
        switch preset {
        case .graphite: break
        case .ion, .arc:
            glow = 2
            thickness = 1.5
        case .ember, .ferro:
            trace = .matrix
            thickness = 2.5
            light.start = Pigment(lightness: 0.56, chroma: 0.2, hue: 50)
            light.end = Pigment(lightness: 0.47, chroma: 0.23, hue: 355)
            dark.start = Pigment(lightness: 0.89, chroma: 0.16, hue: 85)
            dark.end = Pigment(lightness: 0.7, chroma: 0.23, hue: 10)
        case .tide, .silk:
            trace = .ribbon
            glow = 1.5
            light.start = Pigment(lightness: 0.48, chroma: 0.14, hue: 160)
            light.end = Pigment(lightness: 0.48, chroma: 0.19, hue: 260)
            dark.start = Pigment(lightness: 0.91, chroma: 0.17, hue: 155)
            dark.end = Pigment(lightness: 0.71, chroma: 0.18, hue: 248)
        }
        if let shader = preset.shader {
            trace = shader
            glow = shader == .ferro ? 0.25 : 1.15
            signal.flow = shader == .silk ? .mirror : .forward
            signal.cycles = shader == .ferro ? 1.5 : 2.05
            response = 85
        }
    }

    @MainActor func colours(_ scheme: ColorScheme) -> [Color] {
        let pair = scheme == .dark ? dark : light
        switch paint {
        case .graphite: return [Tokens.color(waveRole, scheme)]
        case .solid: return [pair.start.color]
        case .gradient: return [pair.start.color, pair.end.color]
        }
    }

    @MainActor func borderColours(_ scheme: ColorScheme) -> [Color] {
        let frame = display.frame
        switch frame.ink {
        case .token: return [Tokens.color(frame.outline, scheme)]
        case .solid: return [(scheme == .dark ? frame.darkBorder : frame.lightBorder).color]
        case .waveform: return colours(scheme)
        }
    }

    static let key = "voice.widget.v1"

    static func load(from defaults: UserDefaults = .standard) -> Self {
        guard let data = defaults.data(forKey: key),
              let style = try? JSONDecoder().decode(Self.self, from: data) else { return Self() }
        return style
    }

    func save(to defaults: UserDefaults = .standard) {
        if let data = try? JSONEncoder().encode(self) { defaults.set(data, forKey: Self.key) }
    }
}
