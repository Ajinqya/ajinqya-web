import SwiftUI

// Draw the exported Workbench recipe. Keep the drag surface stable when the
// thumb grows, and expose a stepped native range to accessibility clients.
struct WorkbenchSlider: View {
    let label: String
    @Binding var value: Double
    let range: ClosedRange<Double>
    let step: Double
    let hue: Bool
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var enabled
    @Environment(\.accessibilityReduceMotion) private var reduced
    @FocusState private var focused: Bool
    @GestureState private var dragging = false
    @State private var hovered = false
    @State private var keyboard = true

    init(_ label: String, _ value: Binding<Double>, _ range: ClosedRange<Double>, _ step: Double, hue: Bool = false) {
        self.label = label
        self._value = value
        self.range = range
        self.step = step
        self.hue = hue
    }

    static func snap(_ raw: Double, in range: ClosedRange<Double>, step: Double) -> Double {
        let ticks = ((raw - range.lowerBound) / step).rounded()
        return min(range.upperBound, max(range.lowerBound, range.lowerBound + ticks * step))
    }

    private func update(_ raw: Double) {
        let next = Self.snap(raw, in: range, step: step)
        if enabled && next != value { value = next }
    }

    private static let spectrum = stride(from: 0.0, through: 360.0, by: 15).map {
        WidgetStyle.Pigment(lightness: 0.7, chroma: 0.14, hue: $0).color
    }

    var body: some View {
        let r = Tokens.shared.slider
        let shape = RoundedRectangle(cornerRadius: r.radius)
        let canvas = Tokens.color("bg-neutral", scheme)
        let span = range.upperBound - range.lowerBound
        let ratio = min(1, max(0, (value - range.lowerBound) / span))
        let scale = dragging ? 0.94 : hovered && enabled ? 1 + r.growth / r.thumb : 1
        GeometryReader { proxy in
            let travel = max(1, proxy.size.width - r.thumb)
            let x = travel * ratio
            ZStack(alignment: .leading) {
                Group {
                    if hue {
                        LinearGradient(colors: Self.spectrum, startPoint: .leading, endPoint: .trailing)
                    } else {
                        Tokens.color(r.roles.rail, scheme)
                            .overlay(alignment: .leading) {
                                Tokens.color(r.roles.fill, scheme).frame(width: x + r.thumb / 2)
                            }
                    }
                }
                .frame(height: r.track)
                .clipShape(shape)
                shape.fill(Tokens.color(r.roles.handle, scheme))
                    .overlay(shape.strokeBorder(canvas, lineWidth: 1))
                    .frame(width: r.thumb, height: r.thumb)
                    .overlay {
                        if focused && keyboard && enabled {
                            shape.inset(by: -3).stroke(Tokens.color("ring-focus", scheme), lineWidth: 2)
                        }
                    }
                    .scaleEffect(scale)
                    .animation(reduced ? nil : .easeOut(duration: r.duration / 1000), value: scale)
                    .offset(x: x)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0)
                .updating($dragging) { _, state, _ in state = true }
                .onChanged { event in
                    keyboard = false
                    focused = true
                    update(range.lowerBound + (event.location.x - r.thumb / 2) / travel * span)
                })
        }
        .frame(height: 32)
        .opacity(enabled ? 1 : 0.45)
        .onHover { hovered = $0 }
        .focusable(enabled)
        .focusEffectDisabled()
        .focused($focused)
        .onChange(of: focused) { if !focused { keyboard = true } }
        .onKeyPress(keys: [.leftArrow, .downArrow, .upArrow, .rightArrow, .home, .end],
                    phases: [.down, .repeat]) { press in
            keyboard = true
            switch press.key {
            case .home: update(range.lowerBound)
            case .end: update(range.upperBound)
            case .leftArrow, .downArrow: update(value - step)
            default: update(value + step)
            }
            return .handled
        }
        .accessibilityRepresentation {
            Slider(value: Binding(get: { value }, set: { update($0) }), in: range, step: step) { Text(label) }
                .accessibilityValue(value.formatted(.number.precision(.fractionLength(0...3))))
                .accessibilityAdjustableAction { update(value + ($0 == .increment ? step : -step)) }
        }
    }
}
