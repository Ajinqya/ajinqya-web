import SwiftUI

struct ReviewControls: View {
    @ObservedObject var voice: Voice
    @ObservedObject var session: ReviewSession
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        if voice.forReview {
            if voice.state == .recording {
                Action("Discard take") { voice.cancel() }
                Action("Stop and review", solid: true) { voice.stop() }
            } else {
                Text(voice.state == .permission ? "Waiting for microphone access" : "Analysing your recording…")
                Action("Cancel") { voice.cancel() }
            }
        } else if voice.state != .idle {
            Text("Finish dictating to record a take").foregroundStyle(Tokens.color("text-subtle", scheme))
        } else {
            if !session.takes.isEmpty {
                Action(session.takes.count == 1 ? "Clear take" : "Clear both takes") { session.clear() }
            }
            if session.takes.count < 2 {
                Action(session.takes.isEmpty ? "Record for review" : "Record take 2", solid: true) {
                    voice.begin(reviewOnly: true)
                }.disabled(voice.capturing)
            }
        }
    }
}

struct SpeakingReview: View {
    @ObservedObject var voice: Voice
    @ObservedObject var session: ReviewSession
    @Environment(\.colorScheme) private var scheme
    private var quiet: Color { Tokens.color("text-subtle", scheme) }
    @State private var showGaps = false

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if let take = session.current {
                HStack {
                    if session.takes.count == 2 {
                        Choices("Compare", $session.selection, [(0, "Take 1"), (1, "Take 2")])
                    } else {
                        Text("Take 1").font(.workbench("sm", strong: true))
                        Spacer()
                    }
                    Text(session.purpose.rawValue).foregroundStyle(quiet)
                }
                Text(session.purpose.question)
                ReviewTimeline(session: session, take: take).id(take.id)
                HStack {
                    Choices("Replay", $showGaps, [(false, "Transcript"), (true, "Quiet gaps (\(take.analysis.gaps.count))")])
                }
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 0) {
                        if showGaps {
                            Text("Gaps mark at least 0.4 seconds of quiet between sounds. Choose one to hear it in context.")
                                .foregroundStyle(quiet).padding(.bottom, 6)
                            ForEach(take.analysis.gaps, id: \.lowerBound) { gap in
                                let length = gap.upperBound - gap.lowerBound
                                replay(gap.lowerBound, String(format: "%.1f seconds", length), lead: 1.5)
                            }
                        } else if let phrases = take.phrases {
                            if phrases.isEmpty {
                                Text("No transcript for this take. Pace needs an installed English speech model and recognisable English speech.")
                                    .foregroundStyle(quiet)
                            } else {
                                ForEach(phrases.indices, id: \.self) { i in
                                    replay(phrases[i].start, phrases[i].text, lead: 0.1)
                                }
                            }
                        } else {
                            Text("Checking for speech on this Mac…").foregroundStyle(quiet)
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }.id(take.id).scrollBounceBehavior(.basedOnSize)
                Text("Closing this window clears your takes. Your shortcut starts dictation.")
                    .font(.workbench("xs")).foregroundStyle(quiet)
            } else {
                Choices("Practise", $session.purpose, ReviewSession.Purpose.allCases.map { ($0, $0.rawValue) })
                Divider()
                Text("Speaking review").font(.workbench("lg", strong: true)).padding(.top, 8)
                Text("Speak for about a minute. Listen back to how your pitch and volume change, then try explaining the same thought again.")
                Text(session.purpose.question).font(.workbench("sm", strong: true)).padding(.vertical, 6)
                Text("Review runs on this Mac. Voice keeps up to two takes in memory until you clear them or close this window. Nothing goes to Groq, your clipboard or History.")
                Text("An installed English speech model adds a transcript and estimated pace. Your usual shortcut still starts dictation.")
                    .foregroundStyle(quiet)
            }
        }
        .disabled(voice.state != .idle)
        .onDisappear { session.stopPlayback() }
        .onChange(of: session.current?.id) { showGaps = false }
    }

    private func replay(_ time: Double, _ text: String, lead: Double) -> some View {
        Button {
            session.play(from: time - lead)
        } label: {
            HStack(alignment: .firstTextBaseline, spacing: 12) {
                Text(clockLabel(time)).monospacedDigit().foregroundStyle(quiet)
                Text(text).multilineTextAlignment(.leading)
            }
            .padding(.vertical, 5).frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help("Play from \(clockLabel(max(0, time - lead)))")
    }
}

private func clockLabel(_ time: Double) -> String {
    String(format: "%d:%02d", Int(time) / 60, Int(time) % 60)
}

private struct ReviewTimeline: View {
    @ObservedObject var session: ReviewSession
    let take: SpeakingTake
    @Environment(\.colorScheme) private var scheme
    private var quiet: Color { Tokens.color("text-subtle", scheme) }
    private var analysis: SpeechAnalysis { take.analysis }
    @State private var hover: Double?

    var body: some View {
        VStack(spacing: 4) {
            HStack {
                Action(session.playing ? "Pause" : "Play", solid: true) {
                    if session.playing { session.pause() } else { session.play() }
                }
                TimelineView(.animation(minimumInterval: 0.2, paused: !session.playing)) { _ in
                    Text("\(clockLabel(session.position)) / \(clockLabel(analysis.duration))").monospacedDigit()
                }
                Spacer()
                if session.playbackFailed {
                    Text("Couldn’t play this take")
                } else if let time = hover, !analysis.frames.isEmpty {
                    let frame = analysis.frames[min(Int(time / SpeechAnalysis.step), analysis.frames.count - 1)]
                    let hz = frame.pitch.map { "\(Int($0.rounded())) Hz" } ?? "No pitch"
                    Text("\(clockLabel(time)) · \(hz) · \(Int(frame.level.rounded())) dBFS")
                        .font(.workbench("xs")).monospacedDigit()
                } else if let rate = take.wordsPerMinute {
                    Text("About \(rate) words/min").help("Transcript words per minute, including pauses")
                }
            }
            HStack(spacing: 10) {
                VStack(alignment: .leading, spacing: 0) {
                    Text("Pitch")
                    Text(analysis.medianPitch.map { "\(Int($0.rounded())) Hz" } ?? "—")
                        .foregroundStyle(quiet).help("Median pitch in voiced frames")
                    Spacer()
                    Text("Mic level").padding(.bottom, 6)
                }.font(.workbench("xs")).frame(width: 62, alignment: .leading)
                GeometryReader { proxy in
                    let width = proxy.size.width
                    chart
                        .overlay(alignment: .leading) {
                            if let hover {
                                Rectangle().fill(quiet).frame(width: 1)
                                    .offset(x: width * hover / analysis.duration)
                            }
                            TimelineView(.animation(minimumInterval: 0.05, paused: !session.playing)) { _ in
                                Rectangle().fill(Tokens.color("text-normal", scheme)).frame(width: 1)
                                    .offset(x: width * session.position / analysis.duration)
                            }
                        }
                        .contentShape(Rectangle())
                        .onContinuousHover { phase in
                            if case let .active(point) = phase, width > 0 {
                                hover = min(1, max(0, point.x / width)) * analysis.duration
                            } else {
                                hover = nil
                            }
                        }
                        .onTapGesture { point in session.play(from: point.x / width * analysis.duration) }
                        .help("Click to listen from here. Shading marks quiet gaps.")
                }
            }.frame(height: 84)
        }
    }

    private var chart: some View {
        Canvas { context, size in
            let ink = Tokens.color("text-normal", scheme)
            let scale = size.width / analysis.duration
            let width = scale * SpeechAnalysis.step
            for gap in analysis.gaps {
                let rect = CGRect(x: gap.lowerBound * scale, y: 0,
                                  width: (gap.upperBound - gap.lowerBound) * scale, height: size.height)
                context.fill(Path(rect), with: .color(ink.opacity(0.09)))
            }
            var pitch = Path(), levels = Path()
            var connected = false
            for (i, frame) in analysis.frames.enumerated() {
                let x = Double(i) * width
                let height = min(1, max(0, (frame.level + 60) / 60)) * 30
                levels.move(to: CGPoint(x: x, y: size.height))
                levels.addLine(to: CGPoint(x: x, y: size.height - height))
                if let hz = frame.pitch {
                    let point = CGPoint(x: x, y: 48 - 45 * log(hz / 65) / log(420 / 65.0))
                    if connected { pitch.addLine(to: point) } else { pitch.move(to: point) }
                    connected = true
                } else {
                    connected = false
                }
            }
            context.stroke(levels, with: .color(quiet), lineWidth: max(1, width * 0.8))
            context.stroke(pitch, with: .color(ink), style: .init(lineWidth: 1.6, lineCap: .round))
        }
        .background(Tokens.color("bg-neutral-subtle", scheme))
        .clipped()
    }
}
