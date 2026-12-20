import AVFoundation
import Foundation
import Synchronization

// Bounded in-memory mono PCM. Capture delivers packets off the main thread.
final class Clip: Sendable {
    static let limitSeconds = 600

    private struct Capture {
        var closed = false
        var bytes = Data()
        var levels = Array(repeating: 0.0, count: 28)
        var sum = 0.0
        var count = 0
        var updated: ContinuousClock.Instant?
    }

    private let capture = Mutex(Capture())
    let rate: Int

    init(rate: Int) { self.rate = rate }

    // Freeze the take immediately, even if the device is still shutting down.
    func close() { capture.withLock { $0.closed = true } }

    // One bar per 40 ms of PCM, independent of the input device's buffer size.
    func append(_ samples: UnsafeBufferPointer<Float>, stride: Int) {
        capture.withLock { data in
            guard !data.closed else { return }
            for i in Swift.stride(from: 0, to: samples.count, by: stride) {
                guard data.bytes.count < rate * Self.limitSeconds * 2 else { break }
                let sample = samples[i].isFinite ? max(-1, min(1, samples[i])) : 0
                var pcm = Int16(sample * 32767).littleEndian
                withUnsafeBytes(of: &pcm) { data.bytes.append(contentsOf: $0) }
                data.sum += Double(sample * sample)
                data.count += 1
                if data.count >= rate / 25 {
                    let db = 10 * log10(max(1e-8, data.sum / Double(data.count)))
                    data.levels.removeFirst()
                    data.levels.append(min(1, max(0, (db + 60) / 54)))
                    data.count = 0
                    data.sum = 0
                    data.updated = .now
                }
            }
        }
    }

    var levels: [Double] {
        capture.withLock { data in
            guard let time = data.updated, time.duration(to: .now) < .milliseconds(400) else { return [] }
            return data.levels
        }
    }

    var seconds: Double { capture.withLock { Double($0.bytes.count) / (2 * Double(rate)) } }

    // The captioner pulls only unread samples, without sharing the growing Data
    // buffer or doing recognition and resampling on the real-time audio thread.
    func readPCM(from offset: Int, into destination: UnsafeMutableBufferPointer<Int16>) -> Int {
        capture.withLock { data in
            let count = min(destination.count, data.bytes.count / 2 - offset)
            guard count > 0 else { return 0 }
            data.bytes.copyBytes(to: destination, from: (offset * 2)..<((offset + count) * 2))
            return count
        }
    }

    // Keep playback at the input rate for short review takes. Send only
    // 16 kHz mono for dictation, resampling off the audio and UI threads.
    @concurrent
    func wav(forUpload: Bool = false) async throws -> Data {
        try Task.checkCancellation()
        var pcm = capture.withLock { $0.bytes }
        guard seconds >= 0.25 else { throw CocoaError(.fileReadCorruptFile) }
        var rate = self.rate
        if rate > 16000 && (forUpload || seconds > 120) {
            pcm = try downsample(pcm)
            rate = 16000
        }
        var data = Data()
        func put<T: FixedWidthInteger>(_ value: T) {
            var little = value.littleEndian
            withUnsafeBytes(of: &little) { data.append(contentsOf: $0) }
        }
        data.append(contentsOf: "RIFF".utf8)
        put(UInt32(36 + pcm.count))
        data.append(contentsOf: "WAVEfmt ".utf8)
        put(UInt32(16)); put(UInt16(1)); put(UInt16(1))
        put(UInt32(rate)); put(UInt32(rate * 2)); put(UInt16(2)); put(UInt16(16))
        data.append(contentsOf: "data".utf8)
        put(UInt32(pcm.count))
        data.append(pcm)
        return data
    }

    private func downsample(_ pcm: Data) throws -> Data {
        func mono(_ frequency: Int) -> AVAudioFormat? {
            AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: Double(frequency),
                          channels: 1, interleaved: false)
        }
        guard let source = mono(rate), let destination = mono(16000),
              let converter = AVAudioConverter(from: source, to: destination),
              let output = AVAudioPCMBuffer(pcmFormat: destination, frameCapacity: 16000),
              let samples = output.int16ChannelData?[0] else { throw CocoaError(.fileReadUnknown) }
        // AVAudioConverter pulls synchronously, in packets sized for its filter.
        let offset = Mutex(0)
        var result = Data()
        while true {
            try Task.checkCancellation()
            var error: NSError?
            let status = converter.convert(to: output, error: &error) { requested, status in
                offset.withLock { cursor in
                    let count = min(Int(requested), (pcm.count - cursor) / 2)
                    guard count > 0 else { status.pointee = .endOfStream; return nil }
                    guard let input = AVAudioPCMBuffer(pcmFormat: source, frameCapacity: AVAudioFrameCount(count)),
                          let buffer = input.int16ChannelData?[0] else {
                        status.pointee = .noDataNow
                        return nil
                    }
                    input.frameLength = AVAudioFrameCount(count)
                    pcm.copyBytes(to: UnsafeMutableBufferPointer(start: buffer, count: count),
                                  from: cursor..<(cursor + count * 2))
                    cursor += count * 2
                    status.pointee = .haveData
                    return input
                }
            }
            if let error { throw error }
            if status == .endOfStream { break }
            guard status == .haveData, output.frameLength > 0 else { throw CocoaError(.fileReadUnknown) }
            result.append(UnsafeBufferPointer(start: samples, count: Int(output.frameLength)))
        }
        guard abs(result.count - Int(seconds * 32000)) < 3200 else { throw CocoaError(.fileReadCorruptFile) }
        return result
    }
}

struct Options: Codable, Sendable {
    let model: String
    let words: String
    let language: String
    let cleanup: String

    struct Output: Decodable, Sendable {
        var text: String?
        var error: String?
    }

    @concurrent
    func send(_ audio: Data, node: String, script: URL) async throws -> Output {
        let job = Process()
        let input = Pipe(), output = Pipe()
        job.executableURL = URL(fileURLWithPath: node)
        job.arguments = [script.path]
        job.environment = [:]
        job.standardInput = input
        job.standardOutput = output
        job.standardError = FileHandle.nullDevice
        try Task.checkCancellation()
        try job.run()
        return try await withTaskCancellationHandler {
            defer { if job.isRunning { job.terminate() } }
            let writer = input.fileHandleForWriting
            try writer.write(contentsOf: JSONEncoder().encode(self) + Data([10]))
            try writer.write(contentsOf: audio)
            try writer.close()
            let data = try output.fileHandleForReading.readToEnd() ?? Data()
            try Task.checkCancellation()
            return try JSONDecoder().decode(Output.self, from: data)
        } onCancel: {
            if job.isRunning { job.terminate() }
        }
    }
}
