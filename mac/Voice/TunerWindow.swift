import AppKit
import AVFoundation
import Synchronization
import WebKit

// The audio tap only retains a rolling 100 ms window. Downsample a snapshot
// off the tap for the same local detector used on phones.
final class StringSignal: Sendable {
    private let recent = Mutex<[Float]>([])
    let rate: Double
    init(rate: Double) { self.rate = rate }

    func append(_ input: UnsafeBufferPointer<Float>, stride: Int) {
        recent.withLock { samples in
            for i in Swift.stride(from: 0, to: input.count, by: stride) { samples.append(input[i]) }
            let overflow = samples.count - Int(rate / 10)
            if overflow > 0 { samples.removeFirst(overflow) }
        }
    }

    func snapshot() -> (samples: [Float], rate: Double) {
        let input = recent.withLock { $0 }
        let factor = max(1, Int(rate / 8000))
        var output = [Float](repeating: 0, count: input.count / factor)
        for i in output.indices {
            var sum: Float = 0
            for j in 0..<factor { sum += input[i * factor + j] }
            output[i] = sum / Float(factor)
        }
        return (output, rate / Double(factor))
    }
}

@MainActor
final class TunerWindow: NSObject, NSWindowDelegate, WKNavigationDelegate {
    // WebKit retains its message handler. Keep the page's bridge valid across
    // window reopens without retaining the window through the web view.
    private final class Bridge: NSObject, WKScriptMessageHandler {
        weak var owner: TunerWindow?
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            owner?.receive(message)
        }
    }
    private let window: NSWindow
    let web: WKWebView
    private let mayStart: () -> Bool
    private var task: Task<Void, Never>?
    private var engine: AVAudioEngine?

    init(mayStart: @escaping () -> Bool) {
        self.mayStart = mayStart
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 408, height: 700),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        web = WKWebView()
        super.init()
        window.title = "Guitar tuner"
        window.contentMinSize = NSSize(width: 340, height: 580)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.contentView = web
        window.center()
        web.navigationDelegate = self
        let bridge = Bridge()
        bridge.owner = self
        web.configuration.userContentController.add(bridge, name: "tuner")
        if let file = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "tuner") {
            web.loadFileURL(file, allowingReadAccessTo: file.deletingLastPathComponent())
        }
        NSWorkspace.shared.notificationCenter.addObserver(self, selector: #selector(suspend),
            name: NSWorkspace.willSleepNotification, object: nil)
        NSWorkspace.shared.notificationCenter.addObserver(self, selector: #selector(suspend),
            name: NSWorkspace.sessionDidResignActiveNotification, object: nil)
    }

    func open() {
        NSApp.activate()
        window.makeKeyAndOrderFront(nil)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) {
        decisionHandler(navigationAction.request.url?.isFileURL == true ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        stop()
        webView.reload()
    }

    @objc private func suspend() { stop() }
    func windowDidMiniaturize(_ notification: Notification) { stop() }
    func windowWillClose(_ notification: Notification) { stop() }

    private func receive(_ message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true else { return }
        guard message.body as? String == "start" else { stop(notify: false); return }
        guard task == nil, window.isVisible else { return }
        task = Task {
            guard mayStart() else { stop(reason: "Finish recording before tuning"); return }
            let granted = await AVCaptureDevice.requestAccess(for: .audio)
            guard !Task.isCancelled else { return }
            guard granted else { stop(reason: "Allow microphone access, then try again"); return }
            guard mayStart() else { stop(reason: "Finish recording before tuning"); return }
            do {
                let engine = AVAudioEngine()
                let input = engine.inputNode
                let format = input.outputFormat(forBus: 0)
                guard format.sampleRate >= 8000, format.channelCount > 0,
                      format.commonFormat == .pcmFormatFloat32 else { throw CocoaError(.fileReadUnknown) }
                let signal = StringSignal(rate: format.sampleRate)
                input.installTap(onBus: 0, bufferSize: 1024, format: format) { @Sendable buffer, _ in
                    guard let source = buffer.floatChannelData?[0] else { return }
                    let stride = Int(buffer.stride)
                    signal.append(.init(start: source, count: Int(buffer.frameLength) * stride), stride: stride)
                }
                self.engine = engine
                try engine.start()
                while !Task.isCancelled {
                    try await Task.sleep(for: .milliseconds(55))
                    guard engine.isRunning else { throw CocoaError(.fileReadUnknown) }
                    let signal = signal.snapshot()
                    _ = try await web.callAsyncJavaScript("window.tunerInput(pcm, rate)",
                        arguments: ["pcm": signal.samples, "rate": signal.rate], in: nil, contentWorld: .page)
                }
            } catch {
                if !Task.isCancelled { stop(reason: "Check the microphone and try again") }
            }
        }
    }

    func stop(notify: Bool = true, reason: String = "") {
        guard task != nil else { return }
        task?.cancel()
        task = nil
        engine?.inputNode.removeTap(onBus: 0)
        engine?.stop()
        engine = nil
        if notify {
            web.callAsyncJavaScript("window.tunerStop(reason)", arguments: ["reason": reason],
                                    in: nil, in: .page, completionHandler: nil)
        }
    }
}
