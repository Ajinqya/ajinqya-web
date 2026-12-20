import SwiftUI

// Each row is five diodes, read left to right. Wider words use a tighter
// horizontal pitch. Keep unsupported characters intact rather than dropping them.
struct DisplayText: View {
    @Environment(\.pixelLength) private var pixel
    let word: String
    let type: WidgetStyle.Lettering
    private static let rows: [Character: [Int]] = [
        "A":[14,17,17,31,17,17,17], "B":[30,17,17,30,17,17,30],
        "C":[14,17,16,16,16,17,14], "D":[30,17,17,17,17,17,30],
        "E":[31,16,16,30,16,16,31], "F":[31,16,16,30,16,16,16],
        "G":[14,17,16,23,17,17,15], "H":[17,17,17,31,17,17,17],
        "I":[14,4,4,4,4,4,14],       "J":[7,2,2,2,2,18,12],
        "K":[17,18,20,24,20,18,17], "L":[16,16,16,16,16,16,31],
        "M":[17,27,21,21,17,17,17], "N":[17,25,25,21,19,19,17],
        "O":[14,17,17,17,17,17,14], "P":[30,17,17,30,16,16,16],
        "Q":[14,17,17,17,21,18,13], "R":[30,17,17,30,20,18,17],
        "S":[15,16,16,14,1,1,30],   "T":[31,4,4,4,4,4,4],
        "U":[17,17,17,17,17,17,14], "V":[17,17,17,17,17,10,4],
        "W":[17,17,17,21,21,21,10], "X":[17,17,10,4,10,17,17],
        "Y":[17,17,10,4,4,4,4],     "Z":[31,1,2,4,8,16,31],
        "0":[14,17,19,21,25,17,14], "1":[4,12,4,4,4,4,14],
        "2":[14,17,1,2,4,8,31],     "3":[30,1,1,14,1,1,30],
        "4":[2,6,10,18,31,2,2],     "5":[31,16,16,30,1,1,30],
        "6":[14,16,16,30,17,17,14], "7":[31,1,2,4,8,8,8],
        "8":[14,17,17,14,17,17,14], "9":[14,17,17,15,1,1,14],
        "'":[4,4,8,0,0,0,0], "’":[4,4,8,0,0,0,0], "-":[0,0,0,14,0,0,0],
        ":":[0,4,4,0,4,4,0]
    ]

    private var font: Font {
        let weight: Font.Weight = type.weight == .light ? .light : type.weight == .bold ? .bold : .regular
        switch type.face {
        case .mono: return .system(size: type.size, weight: weight, design: .monospaced)
        case .mac: return .custom(type.family, fixedSize: type.size).weight(weight)
        default: return .custom(Tokens.shared.family, fixedSize: type.size).weight(weight)
        }
    }

    var body: some View {
        GeometryReader { proxy in
            let bounds = proxy.size
            if (type.face == .pixels || type.face == .dots), !word.isEmpty,
               word.count <= 12, word.allSatisfy({ Self.rows[$0] != nil }) {
                matrix(in: bounds)
            } else {
                Text(verbatim: word)
                    .font(font).monospacedDigit()
                    .tracking(type.spacing)
                    .lineLimit(1).minimumScaleFactor(0.5)
                    .frame(width: bounds.width / type.scale, height: bounds.height)
                    .scaleEffect(x: type.scale, y: 1)
                    .frame(width: bounds.width, height: bounds.height)
            }
        }
        .offset(x: type.offset.x * pixel, y: type.offset.y * pixel)
    }

    private func matrix(in bounds: CGSize) -> some View {
        let count = Double(word.count)
        let height = min(type.size, bounds.height)
        let pitch = height / 7
        let advance = 6 * pitch + type.spacing
        let width = (count - 1) * advance + 5 * pitch
        let scale = min(type.scale, bounds.width / width)
        let fill = type.weight == .light ? 0.58 : type.weight == .bold ? 0.97 : 0.75
        let side = pitch * fill
        let left = (bounds.width - width * scale) / 2
        let top = (bounds.height - height) / 2
        return Path { path in
            for (index, letter) in word.enumerated() {
                for (y, row) in (Self.rows[letter] ?? []).enumerated() {
                    for x in 0..<5 where row & (16 >> x) != 0 {
                        let column = Double(index) * advance + Double(x) * pitch
                        let cell = CGRect(x: left + column * scale, y: top + Double(y) * pitch,
                                          width: side * scale, height: side)
                        if type.face == .dots { path.addEllipse(in: cell) }
                        else { path.addRect(cell) }
                    }
                }
            }
        }
    }
}

struct GlassDisplay: ViewModifier {
    let word: String
    let colours: [Color]
    let display: WidgetStyle.Display
    @Environment(\.colorScheme) private var scheme
    @Environment(\.pixelLength) private var pixel
    @Environment(\.accessibilityReduceTransparency) private var opaque

    private var dark: Bool { scheme == .dark }
    private var ink: Color { dark ? .white : .black }
    private var lens: WidgetStyle.Lens { display.lens }
    private var glass: RoundedRectangle { RoundedRectangle(cornerRadius: lens.radius, style: .continuous) }
    private var paint: LinearGradient {
        LinearGradient(colors: colours, startPoint: .leading, endPoint: .trailing)
    }

    private var letters: some View {
        DisplayText(word: word, type: display.lettering)
            .padding(.horizontal, max(5, lens.radius / 2))
            .padding(.vertical, 2)
            .accessibilityHidden(true)
    }

    private var caption: some View {
        letters.foregroundStyle(paint)
            .overlay { letters.foregroundStyle(ink.opacity(dark ? 0.42 : 0.38)) }
            .shadow(color: colours[0].opacity(display.bloom == 0 ? 0 : dark ? 0.52 : 0.18),
                    radius: display.bloom)
    }

    @ViewBuilder private func signal(_ content: Content) -> some View {
        if word.isEmpty {
            content
        } else {
            switch display.words {
            case .solo:
                caption
            case .split:
                let band = display.frame.height / 3
                caption.padding(.bottom, band)
                content.scaleEffect(x: 1, y: band / display.frame.height)
                    .offset(y: band)
            case .cutout:
                // Use solid reverse ink so the waveform never breaks up a glyph.
                ZStack {
                    paint.opacity(0.78)
                    content
                    ink.opacity(0.30)
                    letters.foregroundStyle(dark ? Color.black : Color.white)
                }
            case .overlay:
                content.mask {
                    let edge = word.count > 6 ? 0.07 : 0.18
                    LinearGradient(stops: [
                        .init(color: .white.opacity(0.75), location: 0),
                        .init(color: .white.opacity(0.08), location: edge),
                        .init(color: .white.opacity(0.08), location: 1 - edge),
                        .init(color: .white.opacity(0.75), location: 1)
                    ], startPoint: .leading, endPoint: .trailing)
                }
                caption
            }
        }
    }

    func body(content: Content) -> some View {
        ZStack {
            if lens.enabled {
                LinearGradient(colors: dark ? [Color(white: 0.015), Color(white: 0.078)]
                                            : [Color(white: 0.875), Color(white: 0.97)],
                               startPoint: .top, endPoint: .bottom)
            }
            signal(content)
            if lens.enabled {
                if lens.shadow > 0 {
                    glass.stroke(.black.opacity(lens.shadow), lineWidth: 2 + lens.blur)
                        .offset(y: lens.depth).compositingGroup().blur(radius: lens.blur)
                }
                if !opaque && lens.reflection > 0 {
                    LinearGradient(stops: [
                        .init(color: .white.opacity(dark ? 0.26 : 0.60), location: 0),
                        .init(color: .white.opacity(dark ? 0.08 : 0.16), location: 0.46),
                        .init(color: .clear, location: 0.47),
                        .init(color: .white.opacity(0.1), location: 1)
                    ], startPoint: UnitPoint(x: 0.49, y: 0), endPoint: UnitPoint(x: 0.51, y: 1))
                    .opacity(lens.reflection)
                }
            }
        }
        .frame(width: display.frame.width, height: display.frame.height)
        .clipShape(glass)
        .overlay {
            if lens.enabled {
                glass.strokeBorder(LinearGradient(colors: [ink.opacity(0.6), ink.opacity(0.18), ink.opacity(0.36)],
                                                  startPoint: .top, endPoint: .bottom), lineWidth: pixel)
                    .opacity(lens.rim)
            }
        }
    }
}
