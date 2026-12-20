import AppKit
import SwiftUI

// Two uneven peaks keep the signal recognisable at Dock size. Drop the
// quietest outer pair where there isn't room for seven distinct strokes.
struct VoiceIcon: View {
    let small: Bool

    var body: some View {
        let tile = RoundedRectangle(cornerRadius: 24, style: .continuous)
        ZStack {
            tile.fill(LinearGradient(colors: [Color(white: 0.23), Color(white: 0.055)],
                                     startPoint: .top, endPoint: .bottom))
                .overlay(tile.strokeBorder(LinearGradient(colors: [.white.opacity(0.32), .white.opacity(0.09)],
                                                           startPoint: .top, endPoint: .bottom), lineWidth: 1))
                .frame(width: 104, height: 104)
                .shadow(color: .black.opacity(0.25), radius: 3, y: 3)

            let peaks: [CGFloat] = small ? [24, 68, 32, 52, 20] : [14, 36, 68, 30, 52, 26, 12]
            HStack(spacing: small ? 6 : 5) {
                ForEach(peaks.indices, id: \.self) { index in
                    Capsule()
                        .fill(LinearGradient(colors: [.white, Color(white: 0.88)],
                                             startPoint: .top, endPoint: .bottom))
                        .frame(width: small ? 10 : 7, height: peaks[index])
                }
            }
            .shadow(color: .black.opacity(0.35), radius: 1, y: 1)
        }
        .frame(width: 128, height: 128)
    }
}

let directory = URL(fileURLWithPath: CommandLine.arguments[1])
for points in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let pixels = points * scale
        let renderer = ImageRenderer(content: VoiceIcon(small: pixels <= 32))
        renderer.scale = CGFloat(pixels) / 128
        guard let image = renderer.cgImage, image.width == pixels, image.height == pixels,
              let png = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])
        else { fatalError("Could not render \(pixels) px Voice icon") }
        let suffix = scale == 1 ? "" : "@2x"
        try png.write(to: directory.appending(path: "icon_\(points)x\(points)\(suffix).png"))
    }
}
