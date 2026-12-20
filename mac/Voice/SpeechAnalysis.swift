import Foundation

// Descriptions of a single take. Quiet intervals are candidates for listening,
// not a classification of intent, fluency or even speech.
struct SpeechAnalysis: Sendable {
    struct Frame: Sendable {
        let level: Double
        var pitch: Double?
    }

    static let framesPerSecond = 25
    static let step = 1.0 / Double(framesPerSecond)
    let duration: Double
    let frames: [Frame]
    let gaps: [Range<Double>]
    let medianPitch: Double?

    @concurrent
    static func measure(_ clip: Clip) async throws -> Self {
        let duration = clip.seconds
        let width = (clip.rate + framesPerSecond - 1) / framesPerSecond
        var pcm = [Int16](repeating: 0, count: width)
        var frames = [Frame]()
        for i in 0..<Int(ceil(duration / step)) {
            try Task.checkCancellation()
            let start = i * clip.rate / framesPerSecond
            let end = (i + 1) * clip.rate / framesPerSecond
            let count = pcm.withUnsafeMutableBufferPointer {
                clip.readPCM(from: start, into: .init(rebasing: $0.prefix(end - start)))
            }
            guard count > 0 else { break }
            let samples = pcm.prefix(count)
            let power = samples.reduce(0.0) { $0 + Double($1) * Double($1) } / Double(count)
            let level = 10 * log10(max(1e-9, power / (32768 * 32768)))
            let hz = level > -60 && count >= width - 1 ? pitch(samples, rate: clip.rate) : nil
            frames.append(Frame(level: level, pitch: hz))
        }

        // Use the louder part of this recording as a reference. Ignore isolated
        // spikes, and exclude the silence before and after the speaker.
        let levels = frames.map(\.level).sorted()
        let reference = levels.isEmpty ? -90 : levels[levels.count * 95 / 100]
        let floor = max(-60, reference - 24)
        var lastSound: Int?
        var gaps = [Range<Double>]()
        var pitches = [Double]()
        for i in frames.indices {
            guard frames[i].level > floor else {
                frames[i].pitch = nil
                continue
            }
            if let previous = lastSound, i - previous - 1 >= 10 {
                gaps.append((Double(previous + 1) * step)..<(Double(i) * step))
            }
            lastSound = i
            if let hz = frames[i].pitch { pitches.append(hz) }
        }
        pitches.sort()
        return Self(duration: duration, frames: frames, gaps: gaps,
                    medianPitch: pitches.count >= 5 ? pitches[pitches.count / 2] : nil)
    }

    // Read only the newest 40 ms. Run on the shader worker, never the audio tap.
    static func recentPitch(_ clip: Clip) -> Double? {
        let count = clip.rate / framesPerSecond
        let offset = Int((clip.seconds * Double(clip.rate)).rounded()) - count
        guard count > 0, offset >= 0 else { return nil }
        var pcm = [Int16](repeating: 0, count: count)
        let copied = pcm.withUnsafeMutableBufferPointer { clip.readPCM(from: offset, into: $0) }
        guard copied == count, pcm.contains(where: { $0.magnitude > 32 }) else { return nil }
        return pitch(pcm[...], rate: clip.rate)
    }

    // Estimate periodicity in the speech range. Average adjacent samples to
    // reduce work, remove DC, then prefer the first strong correlation peak.
    private static func pitch(_ samples: ArraySlice<Int16>, rate: Int) -> Double? {
        let stride = max(1, rate / 8000)
        let frequency = Double(rate) / Double(stride)
        let low = Int(frequency / 420), high = Int(ceil(frequency / 65))
        let n = samples.count / stride
        guard low > 1, n > high + 1 else { return nil }
        var x = [Double](repeating: 0, count: n)
        for i in 0..<n {
            for j in 0..<stride { x[i] += Double(samples[i * stride + j]) }
        }
        let mean = x.reduce(0, +) / Double(n)
        for i in x.indices { x[i] -= mean }
        var scores = [Double](repeating: 0, count: high + 2)
        for lag in (low - 1)...(high + 1) {
            var dot = 0.0, energy = 0.0
            for i in lag..<n {
                let a = x[i], b = x[i - lag]
                dot += a * b
                energy += a * a + b * b
            }
            if energy > 0 { scores[lag] = 2 * dot / energy }
        }
        let threshold = max(0.65, (scores.max() ?? 0) * 0.9)
        for lag in low...high where scores[lag] >= threshold {
            let a = scores[lag - 1], b = scores[lag], c = scores[lag + 1]
            guard a < b && b >= c else { continue }
            let hz = frequency / (Double(lag) + 0.5 * (a - c) / (a - 2 * b + c))
            if (65...420).contains(hz) { return hz }
        }
        return nil
    }
}

struct ReviewPhrase: Sendable {
    let start: Double
    let text: String
}

struct SpeakingTake: Identifiable, Sendable {
    let id = UUID()
    let wav: Data
    let analysis: SpeechAnalysis
    var phrases: [ReviewPhrase]?

    var wordsPerMinute: Int? {
        guard let phrases, analysis.duration >= 5 else { return nil }
        let count = phrases.reduce(0) { $0 + $1.text.split(whereSeparator: \.isWhitespace).count }
        return count > 0 ? Int((Double(count) * 60 / analysis.duration).rounded()) : nil
    }
}
