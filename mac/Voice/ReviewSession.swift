import AVFoundation
import SwiftUI

@MainActor
final class ReviewSession: ObservableObject {
    enum Purpose: String, CaseIterable {
        case explanation = "Explain an idea", email = "Email", prompt = "AI prompt"

        var question: String {
            switch self {
            case .explanation: "Could someone explain your idea and why it matters after hearing it once?"
            case .email: "Would the reader know what you need and when you need it?"
            case .prompt: "Did you say what you want the AI to produce and which details it needs to keep?"
            }
        }
    }

    @Published var purpose = Purpose.explanation
    @Published private(set) var takes = [SpeakingTake]()
    @Published var selection = 0 { willSet { stopPlayback() } }
    @Published private(set) var playing = false
    @Published private(set) var playbackFailed = false
    private var player: AVAudioPlayer?
    private var monitor: Task<Void, Never>?
    private var recognition = [Task<Void, Never>]()

    var current: SpeakingTake? { takes.indices.contains(selection) ? takes[selection] : nil }
    var position: Double { player?.currentTime ?? 0 }

    func add(_ take: SpeakingTake, clip: Clip, language: String) {
        guard takes.count < 2 else { return }
        takes.append(take)
        selection = takes.count - 1
        guard take.phrases == nil else { return }
        let id = take.id
        recognition.append(Task { [weak self] in
            let phrases = await LiveSpeech.review(clip, language: language)
            guard !Task.isCancelled, let self, let index = takes.firstIndex(where: { $0.id == id }) else { return }
            takes[index].phrases = phrases
        })
    }

    func play(from seconds: Double? = nil) {
        guard let current else { return }
        if player == nil { player = try? AVAudioPlayer(data: current.wav) }
        guard let player else { playbackFailed = true; return }
        if let seconds { player.currentTime = min(max(seconds, 0), max(0, player.duration - 0.05)) }
        if player.currentTime >= player.duration { player.currentTime = 0 }
        playing = player.play()
        playbackFailed = !playing
        monitor?.cancel()
        monitor = Task { [weak self] in
            while player.isPlaying && !Task.isCancelled {
                try? await Task.sleep(for: .milliseconds(80))
            }
            guard !Task.isCancelled else { return }
            self?.stopPlayback()
        }
    }

    func pause() {
        monitor?.cancel()
        player?.pause()
        playing = false
    }

    func stopPlayback() {
        pause()
        player = nil
        playbackFailed = false
    }

    func clear() {
        recognition.forEach { $0.cancel() }
        recognition.removeAll()
        selection = 0
        takes.removeAll()
    }
}
