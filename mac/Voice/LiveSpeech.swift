import AVFoundation
import Speech
import Synchronization

// Local only. This path never requests a download, opens another microphone,
// writes history or contributes words to the transcript delivered on stop.
enum LiveSpeech {
    static func preferredEnglish(in installed: [Locale]) -> Locale? {
        let english = installed.filter { $0.language.languageCode == "en" }
        return english.first(where: { $0.region == "IN" }) ?? english.first
    }

    @available(macOS 26, *)
    private static func installedEnglish() async -> Locale? {
        guard SpeechTranscriber.isAvailable else { return nil }
        return preferredEnglish(in: await SpeechTranscriber.installedLocales)
    }

    // A stopped clip has a definite end. Finalise the last words even if the
    // speaker stopped the recording in the middle of a sentence.
    @concurrent
    static func review(_ clip: Clip, language: String) async -> [ReviewPhrase] {
        guard #available(macOS 26, *), language.isEmpty || language == "en",
              let locale = await installedEnglish(), !Task.isCancelled else { return [] }
        let module = SpeechTranscriber(locale: locale, transcriptionOptions: [],
                                       reportingOptions: [], attributeOptions: [.audioTimeRange])
        guard let format = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [module]),
              let input = PreviewAudio(clip: clip, format: format, complete: true),
              !Task.isCancelled else { return [] }
        let analyzer = SpeechAnalyzer(modules: [module])
        return await withTaskCancellationHandler {
            do {
                async let phrases = collect(module)
                _ = try await analyzer.analyzeSequence(input)
                try await analyzer.finalizeAndFinishThroughEndOfInput()
                return try await phrases
            } catch {
                await analyzer.cancelAndFinishNow()
                return []
            }
        } onCancel: {
            Task { await analyzer.cancelAndFinishNow() }
        }
    }

    @available(macOS 26, *)
    private static func collect(_ module: SpeechTranscriber) async throws -> [ReviewPhrase] {
        var phrases = [ReviewPhrase]()
        for try await result in module.results {
            try Task.checkCancellation()
            var start = result.range.start.seconds
            var text = ""
            func flush() {
                let line = text.trimmingCharacters(in: .whitespacesAndNewlines)
                if !line.isEmpty, start.isFinite { phrases.append(.init(start: max(0, start), text: line)) }
                text = ""
            }
            for run in result.text.runs {
                if let time = run.audioTimeRange?.start.seconds, time.isFinite {
                    if time - start >= 4 { flush() }
                    if text.isEmpty { start = time }
                }
                text += String(result.text[run.range].characters)
            }
            flush()
        }
        return phrases
    }

    @concurrent
    static func listen(to clip: Clip, language: String,
                       show: @escaping @MainActor @Sendable (String) -> Void) async {
        guard #available(macOS 26, *), language.isEmpty || language == "en", !Task.isCancelled else { return }
        // Dictation usually reports each word sooner than the long-form speech model.
        if let locale = preferredEnglish(in: await DictationTranscriber.installedLocales), !Task.isCancelled {
            let module = DictationTranscriber(locale: locale, preset: .progressiveLongDictation)
            if await preview(clip, using: module, text: { $0.text }, show: show) { return }
        }
        guard !Task.isCancelled, let locale = await installedEnglish(), !Task.isCancelled else { return }
        let module = SpeechTranscriber(locale: locale, preset: .progressiveTranscription)
        _ = await preview(clip, using: module, text: { $0.text }, show: show)
    }

    // Only fall back before the first result. A second pass would replay old words.
    @available(macOS 26, *)
    private static func preview<Module: SpeechModule>(
        _ clip: Clip, using module: Module, text: @Sendable (Module.Result) -> AttributedString,
        show: @escaping @MainActor @Sendable (String) -> Void
    ) async -> Bool {
        guard let format = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [module]),
              let input = PreviewAudio(clip: clip, format: format), !Task.isCancelled else { return false }
        let analyzer = SpeechAnalyzer(modules: [module],
                                      options: .init(priority: .userInitiated, modelRetention: .lingering))
        return await withTaskCancellationHandler {
            var received = false
            do {
                try await analyzer.start(inputSequence: input)
                let captions = Captions()
                async let display: Void = captions.play(show)
                for try await result in module.results {
                    try Task.checkCancellation()
                    received = true
                    await captions.update(String(text(result).characters), start: result.range.start.seconds)
                }
                await captions.finish()
                try await display
            } catch {
                // A missing or interrupted local model must not stop dictation.
                if received && !Task.isCancelled { await show("") }
            }
            await analyzer.cancelAndFinishNow()
            return received
        } onCancel: {
            Task { await analyzer.cancelAndFinishNow() }
        }
    }

}

// Apple delivers multiple revisions in a burst. Replace partial syllables at
// the same position and pace the last few words so they each get a frame.
actor Captions {
    private var start = -1.0
    private var index = 0
    private var last = ""
    private var pending: [String] = []
    private let changed = AsyncStream<Void>.makeStream(bufferingPolicy: .bufferingNewest(1))

    func update(_ phrase: String, start: Double) {
        let words = phrase.split(whereSeparator: \.isWhitespace)
        guard let tail = words.last else { return }
        let word = String(tail).trimmingCharacters(in: .punctuationCharacters).uppercased()
        guard !word.isEmpty else { return }
        if start == self.start, index == words.count {
            guard word != last else { return }
            if !pending.isEmpty { pending.removeLast() }
        }
        self.start = start
        index = words.count
        last = word
        if pending.count == 2 { pending.removeFirst() }
        pending.append(word)
        changed.continuation.yield()
    }

    func finish() { changed.continuation.finish() }

    func play(_ show: @MainActor @Sendable (String) -> Void) async throws {
        for await _ in changed.stream {
            guard !pending.isEmpty else { continue }
            while !pending.isEmpty {
                try Task.checkCancellation()
                await show(pending.removeFirst())
                try await Task.sleep(for: .milliseconds(120))
            }
        }
    }
}

// Backpressure comes from SpeechAnalyzer. Use a fresh output buffer per packet
// and keep the converter's filter state across packets, including at 44.1 kHz.
@available(macOS 26, *)
private struct PreviewAudio: AsyncSequence, Sendable {
    typealias Element = AnalyzerInput
    let clip: Clip
    let source: AVAudioFormat
    let format: AVAudioFormat
    let complete: Bool

    init?(clip: Clip, format: AVAudioFormat, complete: Bool = false) {
        guard let source = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: Double(clip.rate),
                                         channels: 1, interleaved: false) else { return nil }
        self.clip = clip
        self.source = source
        self.format = format
        self.complete = complete
    }

    func makeAsyncIterator() -> Iterator { Iterator(audio: self) }

    final class Iterator: AsyncIteratorProtocol, Sendable {
        let audio: PreviewAudio
        let converter: AVAudioConverter?
        let cursor = Mutex(0)

        init(audio: PreviewAudio) {
            self.audio = audio
            converter = AVAudioConverter(from: audio.source, to: audio.format)
        }

        func next() async throws -> AnalyzerInput? {
            guard let converter else { throw CocoaError(.fileReadUnknown) }
            let clip = audio.clip, source = audio.source
            let capacity = AVAudioFrameCount(audio.format.sampleRate / 10)
            guard let output = AVAudioPCMBuffer(pcmFormat: audio.format, frameCapacity: capacity)
            else { throw CocoaError(.fileReadUnknown) }
            while !Task.isCancelled {
                var error: NSError?
                let status = converter.convert(to: output, error: &error) { [self] requested, status in
                    guard let input = AVAudioPCMBuffer(pcmFormat: source, frameCapacity: requested),
                          let buffer = input.int16ChannelData?[0] else { status.pointee = .endOfStream; return nil }
                    let count = cursor.withLock { offset in
                        let n = clip.readPCM(from: offset, into: .init(start: buffer, count: Int(requested)))
                        offset += n
                        return n
                    }
                    guard count > 0 else {
                        status.pointee = audio.complete ? .endOfStream : .noDataNow
                        return nil
                    }
                    input.frameLength = AVAudioFrameCount(count)
                    status.pointee = .haveData
                    return input
                }
                if let error { throw error }
                if output.frameLength > 0 { return AnalyzerInput(buffer: output) }
                if status == .endOfStream { return nil }
                guard status == .inputRanDry else { throw CocoaError(.fileReadUnknown) }
                try await Task.sleep(for: .milliseconds(25))
            }
            return nil
        }
    }
}
