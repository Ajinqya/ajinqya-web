import Metal
import SwiftUI

// The GPU draws a small monochrome mask. SwiftUI still owns the theme, glass,
// word cutout, glow and outline. Neither the mic tap nor the UI waits for Metal.
struct ShaderFrame: Equatable, Sendable {
    let trace: WidgetStyle.Trace
    let levels: SIMD32<Double>
    let cycles: Double
    let thickness: Double
    let width: Int
    let height: Int
    var demoPitch: Double? = nil
    var pitchResponse = 1.0

    func uniforms(pitch: Double?) -> [Float] {
        var values = (0..<24).map { Float(levels[$0]) }
        let note = pitch.map { min(1, max(0, 0.4 + pitchResponse * (log2($0 / 80) / 2.25 - 0.4))) } ?? 0.4
        let phase = atan2(levels[25], levels[24])
        values += [Float(phase), Float(note), Float(cycles), Float(thickness)]
        values.append(trace == .silk ? 0 : trace == .ferro ? 1 : 2)
        return values
    }
}

actor SignalRenderer {
    static let shared = SignalRenderer()
    private lazy var gpu = MetalMask()

    func image(_ frame: ShaderFrame, clip: Clip? = nil) -> CGImage? {
        guard !Task.isCancelled, let gpu, !Task.isCancelled else { return nil }
        let pitch = frame.pitchResponse == 0 ? nil : clip.flatMap(SpeechAnalysis.recentPitch) ?? frame.demoPitch
        return gpu.draw(frame, pitch: pitch)
    }
}

private final class MetalMask {
    let queue: MTLCommandQueue
    let pipeline: MTLComputePipelineState
    private var pixels: MTLBuffer?

    init?() {
        guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue() else { return nil }
        do {
            let library = try device.makeLibrary(source: Self.source, options: nil)
            guard let kernel = library.makeFunction(name: "signalMask") else { return nil }
            pipeline = try device.makeComputePipelineState(function: kernel)
            self.queue = queue
        } catch {
            NSLog("Voice shader unavailable: %@", error.localizedDescription)
            return nil
        }
    }

    func draw(_ frame: ShaderFrame, pitch: Double?) -> CGImage? {
        let w = frame.width, h = frame.height
        guard (1...512).contains(w), (1...160).contains(h) else { return nil }
        let count = w * h * 4
        if (pixels?.length ?? 0) < count {
            pixels = queue.device.makeBuffer(length: count, options: .storageModeShared)
        }
        guard let pixels, let command = queue.makeCommandBuffer(),
              let encoder = command.makeComputeCommandEncoder() else { return nil }
        encoder.setComputePipelineState(pipeline)
        encoder.setBuffer(pixels, offset: 0, index: 0)
        frame.uniforms(pitch: pitch).withUnsafeBytes { bytes in
            encoder.setBytes(bytes.baseAddress!, length: bytes.count, index: 1)
        }
        encoder.dispatchThreads(.init(width: w, height: h, depth: 1),
                                threadsPerThreadgroup: .init(width: 8, height: 8, depth: 1))
        encoder.endEncoding()
        command.commit()
        command.waitUntilCompleted()
        // Copy before the next draw reuses this actor's buffer.
        guard command.status == .completed,
              let provider = CGDataProvider(data: Data(bytes: pixels.contents(), count: count) as CFData)
        else { return nil }
        return CGImage(width: w, height: h, bitsPerComponent: 8, bitsPerPixel: 32,
                       bytesPerRow: w * 4, space: CGColorSpaceCreateDeviceRGB(),
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
                       provider: provider, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
    }

    // v[0...23] is the scrolling envelope. Pitch bends the field independently
    // of volume. Keep phase periodic and collapse to a hairline during silence.
    private static let source = """
    #include <metal_stdlib>
    using namespace metal;

    kernel void signalMask(device uchar4 *out [[buffer(0)]], constant float *v [[buffer(1)]],
                           uint2 id [[thread_position_in_grid]], uint2 size [[threads_per_grid]]) {
        float2 uv = (float2(id) + 0.5) / float2(size);
        float x = uv.x, y = 2.0 * uv.y - 1.0;
        float p = x * 23.0;
        int i = min(22, int(p));
        float a = mix(v[i], v[i+1], smoothstep(0.0, 1.0, fract(p)));
        float t = v[24], pitch = v[25], cycles = v[26];
        float k = x * 6.2831853 * cycles * (0.65 + 0.95 * pitch);
        float w = (1.0 + v[27]) / float(size.y);
        float ink = 0.0;
        if (v[28] < 0.5) {
            // Silk: a twisted, pleated sheet. Folds bunch at the creases.
            for (int n = 0; n < 9; ++n) {
                float f = float(n) / 8.0 - 0.5;
                float fold = 0.58 * sin(k - t + f * 2.7) + 0.38 * cos(k * 0.48 + t + f * 5.0);
                float d = (y - a * fold) / w;
                ink += (0.21 + 0.43 * abs(f)) * exp(-d*d);
            }
        } else if (v[28] < 1.5) {
            // Ferro: magnetic peaks with a bright lip and an inset reflection.
            float teeth = 0.5 + 0.5 * cos(5.0*k + 1.7*sin(k - t) + t);
            float radius = a * (0.32 + 0.64 * pow(teeth, 2.0));
            float d = abs(y - 0.11*a*sin(k+t)) - radius;
            ink = (1.0 - smoothstep(-w, w, d)) * (0.25 + 0.38 * teeth);
            ink += 0.85 * exp(-abs(d)/w) + 0.45 * exp(-abs(d + radius*0.65)/w);
        } else {
            // Arc: two branching discharges with a soft ionised halo.
            float spine = 0.54*sin(k - t) + 0.22*cos(2.7*k + t);
            float spark = 0.13*sin(8.0*k + 2.0*sin(3.0*k + t)) + 0.07*cos(15.0*k-t);
            float d = abs(y - a*(spine + spark)) / w;
            float branch = abs(y - a*(0.64*spine - spark + 0.35*cos(1.8*k+t))) / w;
            ink = 1.14*exp(-d*d) + 0.4*exp(-0.35*d) + 0.62*exp(-branch*branch);
        }
        float rest = 0.38 * exp(-abs(y) / w);
        float alpha = mix(rest, saturate(ink), smoothstep(0.0, 0.16, a));
        out[id.y * size.x + id.x] = uchar4(uchar(round(255.0 * alpha)));
    }
    """
}

struct ShaderMask: View {
    let frame: ShaderFrame
    let clip: () -> Clip?
    @State private var image: CGImage?

    var body: some View {
        Group {
            if let image {
                Image(decorative: image, scale: 2).resizable()
            } else {
                // A level-driven fallback while compiling or without Metal.
                Canvas { context, size in
                    let step = size.width / 24
                    for i in 0..<24 {
                        let h = max(1, frame.levels[i] * size.height)
                        let rect = CGRect(x: step * (Double(i) + 0.25), y: (size.height - h) / 2,
                                          width: step / 2, height: h)
                        context.fill(Path(rect), with: .color(.white))
                    }
                }
            }
        }
        .task(id: frame) {
            let next = await SignalRenderer.shared.image(frame, clip: clip())
            if !Task.isCancelled { image = next }
        }
    }
}
