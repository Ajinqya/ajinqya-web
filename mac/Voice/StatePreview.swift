import SwiftUI

// A design surface for the personal build. Only notes are persisted.
struct StatePreview: View {
    static let size = CGSize(width: 1020, height: 680)
    static let minimum = CGSize(width: 880, height: 600)
    @ObservedObject var voice: Voice
    @ObservedObject var flow: PreviewFlow
    @Environment(\.colorScheme) private var system
    @State private var appearance: ColorScheme?
    @State private var name = "Woice"
    @State private var width = 520.0
    @State private var typeSize = 16.0
    @State private var showStatus = true
    @State private var showWord = true
    @State private var rephrase = false
    @State private var original = false

    private var scheme: ColorScheme { appearance ?? voice.scheme ?? system }
    private var paper: Color { Tokens.color("bg-neutral", scheme) }
    private var ink: Color { Tokens.color("text-normal", scheme) }
    private var quiet: Color { Tokens.color("text-subtle", scheme) }
    private var subtle: Color { Tokens.color("bg-neutral-subtle", scheme) }
    private var border: Color { Tokens.color("border-subtle", scheme) }
    private var rule: some View { border.frame(height: 1) }
    private var sample: PreviewFlow.Sample { flow.sample }

    var body: some View {
        HStack(spacing: 0) {
            sidebar.frame(width: 200)
            border.frame(width: 1)
            VStack(spacing: 0) {
                toolbar
                rule
                ZStack {
                    canvas
                    specimen
                        .frame(maxWidth: width)
                        .padding(.horizontal, 24)
                        .padding(.vertical, 14)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .clipped()
                rule
                inspector
            }
        }
        .font(.workbench("sm"))
        .foregroundStyle(ink)
        .tint(ink)
        .background(paper)
        .environment(\.colorScheme, scheme)
        .preferredColorScheme(scheme)
        .onChange(of: flow.step) { original = false; rephrase = false }
        .onChange(of: flow.sample) { original = false; rephrase = false }
        .onExitCommand { flow.show(.ready) }
    }

    private var sidebar: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 9) {
                Mark.waveform.icon(20)
                Text("State preview").font(.workbench(17, strong: true))
            }.padding(.horizontal, 10).frame(height: 58)
            section("After speaking", [.processing, .delivered, .draft, .recovery])
            section("Before stopping", [.recording, .ready, .first])
            Spacer(minLength: 16)
            VStack(alignment: .leading, spacing: 8) {
                Text("Working name").foregroundStyle(quiet).font(.workbench("xs"))
                TextField("Name", text: $name).textFieldStyle(.plain)
                    .padding(8).overlay(Rectangle().strokeBorder(border))
                Text("Sample data only").font(.workbench("xs", strong: true)).padding(.top, 10)
                Text("Mic, uploads and delivery are simulated. Use the buttons here instead of shortcuts.")
                    .foregroundStyle(quiet).font(.workbench("xs")).fixedSize(horizontal: false, vertical: true)
            }.padding(10)
        }
        .padding(.horizontal, 10).padding(.bottom, 8)
    }

    private func section(_ title: String, _ steps: [PreviewFlow.Step]) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.workbench("xs")).foregroundStyle(quiet)
                .padding(.leading, 10).padding(.bottom, 6)
            ForEach(steps, id: \.self) { step in
                let selected = flow.step == step
                Button {
                    flow.show(step)
                } label: {
                    HStack {
                        Text(step.rawValue).font(.workbench("sm", strong: selected))
                        Spacer()
                        if selected { Mark.check.icon(16) }
                    }
                    .padding(.horizontal, 10).frame(height: 34)
                    .background(selected ? Tokens.color("bg-neutral-normal", scheme) : .clear)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }.padding(.top, 18)
    }

    private var toolbar: some View {
        HStack(spacing: 16) {
            menu("Sample", $flow.sample, PreviewFlow.Sample.allCases)
            menu("Result", $flow.result, PreviewFlow.Result.allCases)
            Spacer(minLength: 0)
            if flow.step == .processing && !flow.playing && !flow.waiting {
                Action("Play from here") { flow.process() }
            }
            Button {
                appearance = scheme == .dark ? .light : .dark
            } label: {
                Image(systemName: scheme == .dark ? "sun.max" : "moon")
                    .frame(width: 28, height: 32).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(scheme == .dark ? "Preview light mode" : "Preview dark mode")
            .help("Switch preview theme")
            Action(flow.playing ? "Hold state" : "Replay stop", solid: true) {
                if flow.playing { flow.freeze() } else { flow.replay() }
            }
        }.padding(.horizontal, 20).frame(height: 58)
    }

    private func menu<T: RawRepresentable & Hashable>(_ label: String, _ value: Binding<T>,
                                                      _ cases: [T]) -> some View where T.RawValue == String {
        HStack(spacing: 6) {
            Text(label).foregroundStyle(quiet).font(.workbench("xs"))
            Menu {
                ForEach(cases, id: \.self) { option in
                    Button {
                        value.wrappedValue = option
                    } label: {
                        if value.wrappedValue == option { Label(option.rawValue, systemImage: "checkmark") }
                        else { Text(option.rawValue) }
                    }
                }
            } label: {
                Text(value.wrappedValue.rawValue)
            }
            .menuStyle(.borderlessButton).fixedSize()
            .accessibilityLabel(label).accessibilityValue(value.wrappedValue.rawValue)
        }
        .disabled(flow.playing)
    }

    private var canvas: some View {
        Canvas { context, size in
            var dots = Path()
            for y in stride(from: 10.0, to: size.height, by: 18) {
                for x in stride(from: 10.0, to: size.width, by: 18) {
                    dots.addEllipse(in: CGRect(x: x, y: y, width: 1.4, height: 1.4))
                }
            }
            context.fill(dots, with: .color(ink.opacity(0.12)))
        }
        .background(subtle)
        .accessibilityHidden(true)
    }

    private var inspector: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 10) {
                Text(flow.step.rawValue).font(.workbench("sm", strong: true))
                Text(flow.step.question).foregroundStyle(quiet).font(.workbench(13))
                    .fixedSize(horizontal: false, vertical: true)
            }
            HStack(spacing: 16) {
                if flow.step == .processing || flow.step == .recording {
                    Toggle("Ask first", isOn: $flow.askFirst)
                        .onChange(of: flow.askFirst) { flow.show(flow.step) }
                    Toggle("Status", isOn: $showStatus)
                    if flow.step == .recording { Toggle("Live word", isOn: $showWord) }
                    Spacer()
                    Text("Wait").foregroundStyle(quiet)
                    WorkbenchSlider("Processing delay", $flow.delay, 0.2...5, 0.1).frame(width: 120)
                    Text(String(format: "%.1f s", flow.delay)).monospacedDigit()
                } else {
                    if flow.step == .recovery {
                        menu("Issue", $flow.issue, PreviewFlow.Issue.allCases)
                    }
                    Spacer(minLength: 0)
                    adjust("Width", $width, 400...600, step: 10)
                    adjust("Type", $typeSize, 13...20, step: 1)
                }
            }.frame(height: 32).disabled(flow.playing)
            PreviewNote(step: flow.step).id(flow.step)
        }
        .padding(.horizontal, 20).padding(.vertical, 14)
    }

    private func adjust(_ title: String, _ value: Binding<Double>, _ range: ClosedRange<Double>,
                        step: Double) -> some View {
        HStack(spacing: 6) {
            Text(title).foregroundStyle(quiet)
            WorkbenchSlider(title, value, range, step).frame(width: 90)
            Text("\(Int(value.wrappedValue)) pt").font(.workbench("xs")).monospacedDigit()
        }
    }

    @ViewBuilder private var specimen: some View {
        switch flow.step {
        case .processing, .recording, .delivered:
            capture
        case .draft:
            draftView
        case .recovery:
            window {
                Text(flow.issue.message).font(.workbench(typeSize)).fixedSize(horizontal: false, vertical: true)
                HStack {
                    Action("Dismiss") { flow.show(.ready) }
                    Spacer()
                    Action(flow.issue.action, solid: true) { flow.recover() }
                }
            }
        case .first, .ready:
            let first = flow.step == .first
            window {
                Text(first ? "Try your first dictation" : "Ready to dictate")
                    .font(.workbench(typeSize + 6, strong: true))
                Text(first ? "Allow microphone access to record. Groq transcribes the audio you send."
                     : "Place your cursor in a text field. \(voice.shortcutHint)")
                    .font(.workbench(typeSize)).fixedSize(horizontal: false, vertical: true)
                HStack {
                    if first { Action("Deny access") { flow.issue = .mic; flow.show(.recovery) } }
                    Spacer()
                    Action(first ? "Allow and try" : "Record", solid: true) { flow.show(.recording) }
                }
            }
        }
    }

    private var destination: some View {
        VStack(alignment: .leading, spacing: 18) {
            Text("AI prompt").foregroundStyle(quiet).font(.workbench("xs"))
            Text(flow.draft + "▏").font(.workbench(typeSize)).lineLimit(8)
                .frame(maxWidth: .infinity, alignment: .leading)
                .opacity(flow.inserted ? 1 : 0)
                .accessibilityHidden(!flow.inserted)
                .overlay(alignment: .topLeading) {
                    if !flow.inserted {
                        Text("▏Write a message…").font(.workbench(typeSize)).foregroundStyle(quiet)
                    }
                }
        }
        .padding(22).background(paper).overlay(Rectangle().strokeBorder(border))
    }

    private var capture: some View {
        let working = flow.step == .processing
        let size = PanelLayout.size(for: .recording, control: Tokens.shared.controls[min(2, max(0, voice.size))].height,
                                    display: voice.widget.display)
        return VStack(spacing: 30) {
            destination
            if flow.step == .delivered {
                Color.clear.frame(height: size.height)
            } else if flow.waiting {
                HStack(spacing: 8) {
                    Action("Discard", mark: .close) { flow.show(.ready) }
                    Text("Groq")
                    Action("Transcribe", solid: true) { flow.process() }
                }
                .frame(width: 208, height: 40)
                .background(paper).overlay(Rectangle().strokeBorder(border))
            } else {
                VoicePanel(voice: voice, preview: flow.closing ? .exit : .still,
                           processing: working, sampleWord: showWord ? "LATER" : "",
                           simulation: .init(stop: flow.stop, cancel: { flow.show(.ready) }, closed: flow.finishExit),
                           samples: WidgetEditor.demo)
                    .frame(width: size.width, height: size.height)
            }
            Text(!working ? "Recording" : flow.waiting ? "Recording stopped. Audio is on this Mac."
                 : "Transcribing with Groq. Cancelling won’t recall sent audio.")
                .font(.workbench(13)).foregroundStyle(quiet)
                .opacity(showStatus && !flow.closing && flow.step != .delivered ? 1 : 0)
        }
    }

    private func window<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(spacing: 8) {
                Mark.waveform.icon(20)
                Text(name.isEmpty ? "Woice" : name).font(.workbench("sm", strong: true)).lineLimit(1)
                Spacer()
            }
            rule
            content()
        }
        .padding(22)
        .background(paper).overlay(Rectangle().strokeBorder(border))
        .shadow(color: .black.opacity(scheme == .dark ? 0.16 : 0.045), radius: 12, y: 5)
    }

    private var draftView: some View {
        window {
            HStack {
                Text(rephrase ? "A word to try" : "Check the wording").font(.workbench(19, strong: true))
                Spacer()
                Button(rephrase ? "Back to draft" : original ? "Hide transcript" : "Show transcript") {
                    if rephrase { rephrase = false } else { original.toggle() }
                }.buttonStyle(.plain).foregroundStyle(quiet)
            }
            if rephrase {
                Text(sample.phrase.word).font(.workbench(typeSize + 2, strong: true))
                Text(sample.phrase.meaning).foregroundStyle(quiet)
                Text(sample.phrase.example).font(.workbench(typeSize))
                    .fixedSize(horizontal: false, vertical: true)
                HStack {
                    Action("Keep draft") { rephrase = false }
                    Spacer()
                    Action("Use rephrasing", solid: true) {
                        flow.beforeRephrase = flow.draft
                        flow.draft = sample.phrase.example
                        flow.copied = false
                        rephrase = false
                    }
                }
            } else {
                if original {
                    ScrollView {
                        Text(sample.transcript).font(.workbench(14)).foregroundStyle(quiet)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }.frame(height: 62)
                } else {
                    HStack(spacing: 6) {
                        Text("Transcript").foregroundStyle(quiet)
                        Text(sample.original).font(.workbench("sm", strong: true))
                        Spacer()
                        Text("Suggested").foregroundStyle(quiet)
                        Text(sample.change).font(.workbench("sm", strong: true))
                    }
                }
                TextEditor(text: $flow.draft)
                    .font(.workbench(typeSize)).scrollContentBackground(.hidden)
                    .padding(8).frame(height: 98)
                    .background(subtle).overlay(Rectangle().strokeBorder(border))
                    .accessibilityLabel("Editable draft")
                HStack {
                    Button("Keep “\(sample.original)”") { flow.draft = sample.cleaned }
                        .disabled(flow.draft != sample.proposal)
                    Button("Use “\(sample.change)”") { flow.draft = sample.proposal }
                        .disabled(flow.draft != sample.cleaned)
                    Spacer()
                    Button("Reset draft") {
                        flow.draft = sample.cleaned
                        flow.beforeRephrase = nil
                        flow.copied = false
                    }
                }.font(.workbench(13)).buttonStyle(.plain).foregroundStyle(quiet)
                HStack(spacing: 8) {
                    if let previous = flow.beforeRephrase {
                        Action("Undo rephrasing") {
                            flow.draft = previous
                            flow.beforeRephrase = nil
                        }.disabled(flow.draft != sample.phrase.example)
                    } else {
                        Action("Rephrase") { rephrase = true }
                            .disabled(flow.draft != sample.cleaned)
                            .help("Try another way to say the sample draft. Reset your edits to use this example.")
                    }
                    Spacer()
                    Action(flow.copied ? "Copied" : "Copy draft", solid: true) { flow.copied = true }
                        .disabled(flow.draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
        }
    }

}

private struct PreviewNote: View {
    @AppStorage private var note: String

    init(step: PreviewFlow.Step) {
        _note = AppStorage(wrappedValue: "", "voice.preview.note." + step.rawValue)
    }

    var body: some View {
        TextField("Design note for this state · saved on this Mac", text: $note)
            .textFieldStyle(.plain).font(.workbench(13)).padding(8)
            .background(Tokens.color("bg-neutral-subtle", scheme))
            .accessibilityLabel("Design note for this state")
    }

    @Environment(\.colorScheme) private var scheme
}
