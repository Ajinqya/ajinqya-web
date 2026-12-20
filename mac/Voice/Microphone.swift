import AVFoundation
import CoreAudio
import IOKit
import Synchronization

struct Microphone: Identifiable, Equatable, Sendable {
    let id: String
    let name: String
    let builtIn: Bool

    static var lidClosed: Bool {
        let port = IOServiceGetMatchingService(kIOMainPortDefault, IOServiceMatching("IOPMrootDomain"))
        guard port != 0 else { return false }
        defer { IOObjectRelease(port) }
        return IORegistryEntryCreateCFProperty(port, "AppleClamshellState" as CFString,
                                               kCFAllocatorDefault, 0)?.takeRetainedValue() as? Bool ?? false
    }

    static func discover() -> [Self] {
        AVCaptureDevice.DiscoverySession(deviceTypes: [.microphone, .external], mediaType: .audio,
                                         position: .unspecified).devices.filter(\.isConnected).map {
            Self(id: $0.uniqueID, name: $0.localizedName,
                 builtIn: UInt32(bitPattern: $0.transportType) == kAudioDeviceTransportTypeBuiltIn)
        }
    }

    // An empty primary follows the system. An empty backup means no fallback.
    static func route(_ devices: [Self], primary: String, backup: String, system: String?,
                      closed: Bool) -> [Self] {
        let first = primary.isEmpty ? system ?? "" : primary
        let choices = first == backup ? [first] : [first, backup]
        return choices.compactMap { id in
            devices.first { $0.id == id && !(closed && $0.builtIn) }
        }
    }
}

// One session with one explicit device input per attempt. No system-wide
// device mutation. Session state and delegates are confined to the serial queue.
final class Recorder: NSObject, AVCaptureAudioDataOutputSampleBufferDelegate, @unchecked Sendable {
    enum Event { case live, unavailable, lost }
    private static let queue = DispatchQueue(label: "workbench.voice.input", qos: .userInitiated)
    private let session = AVCaptureSession()
    private let stopped = Mutex(false)
    let clip = Clip(rate: 48000)
    let source: Microphone
    private let notify: @MainActor @Sendable (Recorder, Event) -> Void
    private var lastPacket: ContinuousClock.Instant?
    private var device: AVCaptureDevice?

    init(_ source: Microphone, notify: @escaping @MainActor @Sendable (Recorder, Event) -> Void) {
        self.source = source
        self.notify = notify
    }

    #if VOICE_TESTS
    @MainActor func simulate(_ event: Event) { notify(self, event) }
    #endif

    func start() {
        Self.queue.async { [self] in
            guard !stopped.withLock({ $0 }) else { return }
            guard let mic = AVCaptureDevice(uniqueID: source.id), mic.isConnected, mic.hasMediaType(.audio),
                  !source.builtIn || !Microphone.lidClosed,
                  let input = try? AVCaptureDeviceInput(device: mic), session.canAddInput(input)
            else { return fail() }
            device = mic
            session.addInput(input)
            let output = AVCaptureAudioDataOutput()
            output.audioSettings = [
                AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: clip.rate,
                AVNumberOfChannelsKey: 1, AVLinearPCMIsFloatKey: true,
                AVLinearPCMBitDepthKey: 32, AVLinearPCMIsBigEndianKey: false,
                AVLinearPCMIsNonInterleaved: false
            ]
            guard session.canAddOutput(output) else { return fail() }
            session.addOutput(output)
            output.setSampleBufferDelegate(self, queue: Self.queue)
            guard !stopped.withLock({ $0 }) else { return }
            session.startRunning()
            guard session.isRunning else { return fail() }
            monitor(since: .now)
        }
    }

    // Loss of packets is different from silence: a quiet room still sends PCM.
    private func monitor(since start: ContinuousClock.Instant) {
        Self.queue.asyncAfter(deadline: .now() + .milliseconds(400)) { [weak self] in
            guard let self, !stopped.withLock({ $0 }) else { return }
            let stalled = lastPacket.map { $0.duration(to: .now) > .seconds(1) }
                ?? (start.duration(to: .now) > .seconds(5))
            guard !stalled, session.isRunning, device?.isConnected == true,
                  !source.builtIn || !Microphone.lidClosed else { return fail() }
            monitor(since: start)
        }
    }

    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer,
                       from connection: AVCaptureConnection) {
        guard !stopped.withLock({ $0 }) else { return }
        let count = CMSampleBufferGetNumSamples(sampleBuffer)
        guard count > 0 else { return }
        guard let format = CMSampleBufferGetFormatDescription(sampleBuffer),
              let audio = CMAudioFormatDescriptionGetStreamBasicDescription(format)?.pointee,
              audio.mSampleRate == Double(clip.rate), audio.mChannelsPerFrame == 1,
              audio.mFormatID == kAudioFormatLinearPCM, audio.mBitsPerChannel == 32,
              audio.mFormatFlags & kAudioFormatFlagIsFloat != 0,
              let buffer = CMSampleBufferGetDataBuffer(sampleBuffer),
              CMBlockBufferGetDataLength(buffer) >= count * MemoryLayout<Float>.stride
        else { return fail() }
        var samples = [Float](repeating: 0, count: count)
        let result = samples.withUnsafeMutableBytes {
            CMBlockBufferCopyDataBytes(buffer, atOffset: 0, dataLength: $0.count, destination: $0.baseAddress!)
        }
        guard result == noErr else { return fail() }
        samples.withUnsafeBufferPointer { clip.append($0, stride: 1) }
        if lastPacket == nil { Task { @MainActor in notify(self, .live) } }
        lastPacket = .now
    }

    private func fail() {
        let event: Event = lastPacket == nil ? .unavailable : .lost
        stop()
        Task { @MainActor in notify(self, event) }
    }

    func stop() {
        guard stopped.withLock({ flag in if flag { return false }; flag = true; return true }) else { return }
        clip.close()
        Self.queue.async { [self] in
            if session.isRunning { session.stopRunning() }
            for output in session.outputs {
                (output as? AVCaptureAudioDataOutput)?.setSampleBufferDelegate(nil, queue: nil)
            }
        }
    }
}
