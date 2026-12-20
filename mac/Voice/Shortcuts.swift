import AppKit
import Carbon.HIToolbox

struct Shortcut: Codable, Equatable {
    let code: UInt32
    let modifiers: UInt32
    let label: String

    static let standard = Shortcut(code: UInt32(kVK_Space), modifiers: UInt32(controlKey),
                                   label: "⌃Space")

    static func capture(_ event: NSEvent) -> Shortcut? {
        let flags = event.modifierFlags
        guard !flags.intersection([.control, .option, .command]).isEmpty else { return nil }
        let code = UInt32(event.keyCode)
        let key = code == kVK_Space ? "Space" : (event.characters(byApplyingModifiers: []) ?? "").uppercased()
        guard code == kVK_Space || (key.count == 1 && (key.first?.isLetter == true || key.first?.isNumber == true))
        else { return nil }
        var modifiers: UInt32 = 0
        var label = ""
        let parts: [(NSEvent.ModifierFlags, Int, String)] = [
            (.control, controlKey, "⌃"), (.option, optionKey, "⌥"),
            (.shift, shiftKey, "⇧"), (.command, cmdKey, "⌘")
        ]
        for (flag, mask, symbol) in parts where flags.contains(flag) {
            modifiers |= UInt32(mask)
            label += symbol
        }
        // Don't steal common app commands such as Paste or Quit.
        guard modifiers != cmdKey else { return nil }
        return Shortcut(code: code, modifiers: modifiers, label: label + key)
    }
}

enum HoldKey: String, CaseIterable, Codable {
    case control = "Control", option = "Option", off = "Off"

    var flag: NSEvent.ModifierFlags? {
        switch self {
        case .control: .control
        case .option: .option
        case .off: nil
        }
    }

    func matches(_ code: UInt16) -> Bool {
        switch self {
        case .control: code == kVK_Control || code == kVK_RightControl
        case .option: code == kVK_Option || code == kVK_RightOption
        case .off: false
        }
    }
}

enum StopGesture: Codable, Equatable {
    // Preserve the extra hold-key tap for people who already used a custom chord.
    case legacy, same, doubleOption, tap(HoldKey), chord(Shortcut)

    var shortcut: Shortcut? {
        if case .chord(let key) = self { return key }
        return nil
    }

    func conflicts(with start: Shortcut?) -> Bool {
        if self == .doubleOption { return start == nil }
        guard let start, let shortcut else { return false }
        return start.code == shortcut.code && start.modifiers == shortcut.modifiers
    }
}

// Recognise only two clean presses, never Option-click, Option+key or a hold.
struct OptionTaps {
    private var down: TimeInterval?
    private var released: TimeInterval?
    private var activity: UInt32 = 0

    mutating func handle(pressed: Bool, time: TimeInterval, activity: UInt32) -> Bool {
        if pressed {
            if self.activity != activity || down != nil { released = nil }
            self.activity = activity
            down = time
            return false
        }
        defer { down = nil }
        guard let down, self.activity == activity, time - down < 0.35 else {
            released = nil
            return false
        }
        if let released, down - released <= 0.35 {
            self.released = nil
            return true
        }
        released = time
        return false
    }
}

struct Trigger {
    enum Input {
        case shortcut(Bool), doubleOption, stopKey, modifierDown, holdElapsed, interrupted, modifierUp, escape
    }
    enum Command { case start, stop, cancel }
    private enum Modifier { case up, pending, holding, stopping, consumed }
    private var modifier = Modifier.up
    private var shortcutDown = false
    var isHolding: Bool { modifier == .holding }

    mutating func handle(_ input: Input, state: Voice.State, doubleOption: Bool = false,
                         stop: StopGesture = .legacy) -> Command? {
        let repeatsStart = stop == .same || stop == .legacy
        switch input {
        case .stopKey:
            if state == .recording { return .stop }
            if state == .permission { return .cancel }
        case .doubleOption:
            guard modifier == .up else { return nil }
            if state == .idle { return doubleOption ? .start : nil }
            guard stop == .doubleOption || (doubleOption && repeatsStart) else { return nil }
            switch state {
            case .recording: return .stop
            case .permission: return .cancel
            default: break
            }
        case .shortcut(let down):
            guard down != shortcutDown else { return nil }
            shortcutDown = down
            guard down else { return nil }
            // A slow shortcut converts a hold into hands-free recording.
            let wasHolding = modifier == .holding
            if modifier != .up { modifier = .consumed }
            if state == .idle { return .start }
            guard repeatsStart else { return nil }
            if state == .permission && !wasHolding { return .cancel }
            if state == .recording && !wasHolding { return .stop }
        case .modifierDown:
            guard modifier == .up else { return nil }
            // Decide on release so a modifier chord doesn't stop a dictation.
            if shortcutDown { modifier = .consumed }
            else if state == .recording || state == .permission {
                modifier = !doubleOption && stop == .legacy ? .stopping : .consumed
            }
            else { modifier = state == .idle ? .pending : .consumed }
        case .holdElapsed:
            guard modifier == .pending, state == .idle else { return nil }
            modifier = .holding
            return .start
        case .interrupted:
            let discard = isHolding && (state == .recording || state == .permission)
            if modifier != .up { modifier = .consumed }
            if discard { return .cancel }
        case .modifierUp:
            defer { modifier = .up }
            if isHolding || modifier == .stopping {
                if state == .permission { return .cancel }
                if state == .recording { return .stop }
            }
        case .escape:
            endSession()
            if state != .idle { return .cancel }
        }
        return nil
    }

    mutating func endSession() {
        if modifier != .up { modifier = .consumed }
    }
}

@MainActor
final class Shortcuts {
    private var record: EventHotKeyRef?
    private var stopRef: EventHotKeyRef?
    private var stopTap: HoldKey?
    private var tapStart: (time: TimeInterval, activity: UInt32)?
    private var escape: EventHotKeyRef?
    private var modifierEscape: EventHotKeyRef?
    private var taps = OptionTaps()
    var holdKey = HoldKey.option {
        didSet {
            hold?.cancel()
            taps = OptionTaps()
            initialActivity = nil
        }
    }
    private var handler: EventHandlerRef?
    private var monitors: [Any] = []
    private var hold: Task<Void, Never>?
    private var initialActivity: UInt32?
    var action: (Trigger.Input) -> Void = { _ in }

    // Only observe modifier changes. Aggregate counts distinguish a bare hold
    // from e.g. Control + C or a Control-click without inspecting typed keys.
    fileprivate static var activity: UInt32 {
        [CGEventType.keyDown, .leftMouseDown, .rightMouseDown, .otherMouseDown, .scrollWheel]
            .reduce(0) { $0 &+ CGEventSource.counterForEventType(.combinedSessionState, eventType: $1) }
    }

    private func modifiersChanged(_ event: NSEvent) {
        let flags = event.modifierFlags.intersection([.control, .option, .command, .shift, .function])
        // A stop tap need not be the hold key. Ignore chords and clicks.
        var stopPressed = false
        if let key = stopTap, key.matches(event.keyCode) {
            if flags == key.flag {
                tapStart = (event.timestamp, Self.activity)
            } else {
                if let start = tapStart, flags.isEmpty, start.activity == Self.activity,
                   event.timestamp - start.time < 0.35 { stopPressed = true }
                tapStart = nil
            }
        } else { tapStart = nil }
        let doubleTap: Bool
        if HoldKey.option.matches(event.keyCode), flags.isEmpty || flags == .option {
            doubleTap = taps.handle(pressed: flags == .option, time: event.timestamp, activity: Self.activity)
        } else {
            taps = OptionTaps()
            doubleTap = false
        }
        // Finish the pending hold before interpreting a double tap.
        defer {
            if stopPressed {
                taps = OptionTaps()
                action(.stopKey)
            } else if doubleTap { action(.doubleOption) }
        }
        guard let flag = holdKey.flag else { return }
        if !flags.contains(flag) {
            guard initialActivity != nil else { return }
            hold?.cancel()
            if let initialActivity, initialActivity != Self.activity { action(.interrupted) }
            initialActivity = nil
            action(.modifierUp)
        } else if flags != flag {
            hold?.cancel()
            action(.interrupted)
        } else if holdKey.matches(event.keyCode), initialActivity == nil {
            initialActivity = Self.activity
            action(.modifierDown)
            hold = Task { [weak self] in
                do { try await Task.sleep(for: .milliseconds(350)) } catch { return }
                guard let self, initialActivity == Self.activity,
                      NSEvent.modifierFlags.contains(flag) else { return }
                taps = OptionTaps()
                action(.holdElapsed)
            }
        }
    }

    func observeModifier() {
        guard monitors.isEmpty else { return }
        if let global = NSEvent.addGlobalMonitorForEvents(matching: .flagsChanged, handler: { [weak self] event in
            self?.modifiersChanged(event)
        }) { monitors.append(global) }
        if let local = NSEvent.addLocalMonitorForEvents(matching: .flagsChanged, handler: { [weak self] event in
            self?.modifiersChanged(event)
            return event
        }) { monitors.append(local) }
    }

    func install(_ shortcut: Shortcut?) -> Bool {
        let events = [kEventHotKeyPressed, kEventHotKeyReleased].map {
            EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32($0))
        }
        let result = InstallEventHandler(GetApplicationEventTarget(), { _, event, context in
            guard let event, let context else { return OSStatus(eventNotHandledErr) }
            var id = EventHotKeyID()
            guard GetEventParameter(event, EventParamName(kEventParamDirectObject),
                  EventParamType(typeEventHotKeyID), nil, MemoryLayout<EventHotKeyID>.size,
                  nil, &id) == noErr, id.signature == 0x57425643 else { return OSStatus(eventNotHandledErr) }
            MainActor.assumeIsolated {
                let owner = Unmanaged<Shortcuts>.fromOpaque(context).takeUnretainedValue()
                let down = GetEventKind(event) == kEventHotKeyPressed
                if id.id == 1 {
                    owner.hold?.cancel()
                    owner.action(.shortcut(down))
                } else if id.id == 4 {
                    if down { owner.action(.stopKey) }
                } else if down {
                    owner.action(.escape)
                }
            }
            return noErr
        }, 2, events, Unmanaged.passUnretained(self).toOpaque(), &handler)
        return result == noErr && replace(with: shortcut)
    }

    // Register the new chord first so a conflict never loses the current binding.
    func replace(with shortcut: Shortcut?) -> Bool {
        guard handler != nil else { return false }
        taps = OptionTaps()
        // Double Option is observed passively. Do not reserve Control + Space.
        guard let shortcut else {
            if let record, UnregisterEventHotKey(record) != noErr { return false }
            record = nil
            return true
        }
        var next: EventHotKeyRef?
        guard RegisterEventHotKey(shortcut.code, shortcut.modifiers,
            EventHotKeyID(signature: 0x57425643, id: 1), GetApplicationEventTarget(), 0, &next) == noErr,
            let next else { return false }
        if let record, UnregisterEventHotKey(record) != noErr {
            UnregisterEventHotKey(next)
            return false
        }
        record = next
        return true
    }

    // Check availability while editing but don't intercept other apps' keys at rest.
    func checkStop(_ gesture: StopGesture) -> Bool {
        guard gesture.shortcut != nil else { return true }
        defer { _ = armStop(nil) }
        return armStop(gesture)
    }

    func armStop(_ gesture: StopGesture?) -> Bool {
        tapStart = nil
        if case .tap(let key) = gesture { stopTap = key } else { stopTap = nil }
        if let key = gesture?.shortcut {
            if stopRef != nil { return true }
            guard handler != nil else { return false }
            return RegisterEventHotKey(key.code, key.modifiers,
                        EventHotKeyID(signature: 0x57425643, id: 4),
                        GetApplicationEventTarget(), 0, &stopRef) == noErr
        }
        if let stopRef { UnregisterEventHotKey(stopRef) }
        stopRef = nil
        return true
    }

    func uninstall() {
        _ = armStop(nil)
        hold?.cancel()
        monitors.forEach { NSEvent.removeMonitor($0) }
        monitors.removeAll()
        initialActivity = nil
        allowEscape(false)
        if let record { UnregisterEventHotKey(record) }
        if let handler { RemoveEventHandler(handler) }
        record = nil
        handler = nil
    }

    func allowEscape(_ active: Bool) {
        guard handler != nil else { return }
        if active {
            if escape == nil {
                RegisterEventHotKey(UInt32(kVK_Escape), 0, EventHotKeyID(signature: 0x57425643, id: 2),
                                    GetApplicationEventTarget(), 0, &escape)
            }
            if modifierEscape == nil, holdKey != .off {
                let mask = holdKey == .option ? optionKey : controlKey
                RegisterEventHotKey(UInt32(kVK_Escape), UInt32(mask),
                                    EventHotKeyID(signature: 0x57425643, id: 3),
                                    GetApplicationEventTarget(), 0, &modifierEscape)
            }
        } else {
            if let escape { UnregisterEventHotKey(escape) }
            if let modifierEscape { UnregisterEventHotKey(modifierEscape) }
            escape = nil
            modifierEscape = nil
        }
    }
}

// A zero-length selection is a caret. Keep the range, never the selected text.
@MainActor
struct Destination {
    let pid: pid_t
    let field: AXUIElement
    let selection: CFRange?

    // AppKit shares a field editor between controls. Check its owner too,
    // otherwise a second field with the same caret could receive the text.
    static func localInsertion() -> ((String, Bool) -> Bool)? {
        guard !IsSecureEventInputEnabled(), let window = NSApp.keyWindow,
              let editor = window.firstResponder as? NSTextView, editor.isEditable,
              editor.selectedRanges.count == 1 else { return nil }
        let field = editor.delegate as? NSTextField
        if editor.isFieldEditor {
            guard let field, !(field is NSSecureTextField), field.currentEditor() === editor else { return nil }
        }
        let range = editor.selectedRange()
        return { [weak editor, weak window, weak field] text, _ in
            guard let window, let editor, NSApp.isActive, window.isKeyWindow,
                  window.firstResponder === editor, editor.isEditable, !IsSecureEventInputEnabled(),
                  editor.selectedRanges.count == 1, editor.selectedRange() == range else { return false }
            if editor.isFieldEditor {
                guard let field, field.isEnabled, field.currentEditor() === editor else { return false }
            }
            editor.insertText(text, replacementRange: range)
            return true
        }
    }

    private static func attribute(_ element: AXUIElement, _ name: String) -> CFTypeRef? {
        var value: CFTypeRef?
        guard AXUIElementCopyAttributeValue(element, name as CFString, &value) == .success
        else { return nil }
        return value
    }

    private static func frontmost() -> (pid: pid_t, app: AXUIElement)? {
        guard AXIsProcessTrusted(), !IsSecureEventInputEnabled(),
              let app = NSWorkspace.shared.frontmostApplication, app.processIdentifier != getpid()
        else { return nil }
        let target = AXUIElementCreateApplication(app.processIdentifier)
        AXUIElementSetMessagingTimeout(target, 0.2)
        return (app.processIdentifier, target)
    }

    static func capture(_ receive: @escaping @MainActor (Destination) -> Void) -> Task<Void, Never>? {
        guard let (pid, target) = frontmost() else { return nil }
        let activity = Shortcuts.activity
        // Observe existing focus first. Enabling a new accessibility tree can
        // replace a web editor's focused element during recording.
        if let value = attribute(target, kAXFocusedUIElementAttribute),
           CFGetTypeID(value) == AXUIElementGetTypeID(),
           attribute(value as! AXUIElement, kAXRoleAttribute) as? String != kAXWindowRole {
            if let field = destination(value, pid: pid) { receive(field) }
            return nil
        }
        let window = attribute(target, kAXFocusedWindowAttribute)
        if attribute(target, "AXManualAccessibility") as? Bool == false {
            AXUIElementSetAttributeValue(target, "AXManualAccessibility" as CFString, kCFBooleanTrue)
        }
        // Wait for a cold web view before resorting to window-only focus.
        guard let window else { return nil }
        return Task {
            do { try await Task.sleep(for: .milliseconds(100)) } catch { return }
            guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid,
                  let now = attribute(target, kAXFocusedWindowAttribute), CFEqual(window, now),
                  let field = current(), field.pid == pid, Shortcuts.activity == activity
            else { return }
            receive(field)
        }
    }

    static func current() -> Destination? {
        guard let (pid, target) = frontmost(),
              let value = attribute(target, kAXFocusedUIElementAttribute)
                ?? attribute(target, kAXFocusedWindowAttribute) else { return nil }
        return destination(value, pid: pid)
    }

    private static func selection(in field: AXUIElement) -> CFRange? {
        var range = CFRange()
        guard let position = attribute(field, kAXSelectedTextRangeAttribute),
              CFGetTypeID(position) == AXValueGetTypeID(),
              AXValueGetValue(position as! AXValue, .cfRange, &range),
              range.location >= 0, range.location != NSNotFound,
              range.length >= 0, range.length <= Int.max - range.location else { return nil }
        return range
    }

    static func acceptsFocus(role: String, editable: Bool, secure: Bool, selections: Int) -> Bool {
        guard !secure, selections <= 1 else { return false }
        // Custom text views, terminal panes and contenteditable often report
        // only a container. Let the app route Paste through its responder chain.
        return editable || [kAXTextFieldRole, kAXTextAreaRole, kAXComboBoxRole,
                            kAXGroupRole, "AXWebArea", kAXScrollAreaRole, kAXWindowRole,
                            kAXUnknownRole].contains(role)
    }

    private static func destination(_ value: CFTypeRef, pid: pid_t) -> Destination? {
        guard CFGetTypeID(value) == AXUIElementGetTypeID() else { return nil }
        let focused = value as! AXUIElement
        guard attribute(focused, kAXSubroleAttribute) as? String != kAXSecureTextFieldSubrole else { return nil }
        var field = focused
        if let editor = attribute(focused, "AXEditableAncestor"),
           CFGetTypeID(editor) == AXUIElementGetTypeID() {
            field = editor as! AXUIElement
        }
        // Focus obtained from the frontmost app can belong to a web content
        // process. Its PID is not necessarily the keyboard event destination.
        let ranges = attribute(field, kAXSelectedTextRangesAttribute) as? [AXValue]
        guard let role = attribute(field, kAXRoleAttribute) as? String,
              acceptsFocus(role: role, editable: attribute(field, "AXEditable") as? Bool == true,
                           secure: attribute(field, kAXSubroleAttribute) as? String == kAXSecureTextFieldSubrole,
                           selections: ranges?.count ?? 0) else { return nil }
        let terminal = isTerminal(NSRunningApplication(processIdentifier: pid)?.bundleIdentifier)
        return Destination(pid: pid, field: field, selection: terminal ? nil : selection(in: field))
    }

    static func isTerminal(_ id: String?) -> Bool {
        ["com.apple.Terminal", "com.googlecode.iterm2", "com.mitchellh.ghostty",
         "dev.warp.Warp-Stable", "net.kovidgoyal.kitty", "org.alacritty"].contains(id ?? "")
    }

    static func canPaste(_ text: String, into id: String?) -> Bool {
        // A newline or control byte can execute a command in a shell.
        !isTerminal(id) || text.rangeOfCharacter(from: .controlCharacters.union(.newlines)) == nil
    }

    func matches(_ now: Destination?) -> Bool {
        guard let now, now.pid == pid, CFEqual(now.field, field) else { return false }
        guard let selection else { return true }
        return selection.location == now.selection?.location && selection.length == now.selection?.length
    }

    func insert(_ text: String, copied: Bool) -> Bool {
        let revision = copied ? NSPasteboard.general.changeCount : nil
        guard matches(Self.current()), let app = NSWorkspace.shared.frontmostApplication,
              app.processIdentifier == pid, Self.canPaste(text, into: app.bundleIdentifier),
              !IsSecureEventInputEnabled() else { return false }
        // A posted key has no acknowledgement. Never attempt a second insert.
        if let revision, CGPreflightPostEventAccess(), let events = Self.pasteEvents(),
           NSPasteboard.general.changeCount == revision {
            events.down.postToPid(pid)
            events.up.postToPid(pid)
            return true
        }
        // Only a confirmed text selection supports a direct write.
        guard selection != nil else { return false }
        return AXUIElementSetAttributeValue(field, kAXSelectedTextAttribute as CFString,
                                            text as CFString) == .success
    }

    static func pasteEvents() -> (down: CGEvent, up: CGEvent)? {
        guard let source = CGEventSource(stateID: .privateState),
              let down = CGEvent(keyboardEventSource: source, virtualKey: CGKeyCode(kVK_ANSI_V), keyDown: true),
              let up = CGEvent(keyboardEventSource: source, virtualKey: CGKeyCode(kVK_ANSI_V), keyDown: false)
        else { return nil }
        down.flags = .maskCommand
        up.flags = .maskCommand
        return (down, up)
    }
}
