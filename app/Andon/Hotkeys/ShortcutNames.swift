import KeyboardShortcuts

/// ⌃⌥↑/↓ step your light up or down, ⌃⌥O switches you off and back on, ⌃⌥S sets your context, ⌃⌥I adds something
/// you're waiting on, ⌃⌥J joins someone.
extension KeyboardShortcuts.Name {
    static let cycleUp = Self("cycleUp", default: .init(.upArrow, modifiers: [.control, .option]))
    static let cycleDown = Self("cycleDown", default: .init(.downArrow, modifiers: [.control, .option]))
    static let toggleOff = Self("toggleOff", default: .init(.o, modifiers: [.control, .option]))
    static let editStatus = Self("editStatus", default: .init(.s, modifiers: [.control, .option]))
    static let editItems = Self("editItems", default: .init(.i, modifiers: [.control, .option]))
    static let joinSomeone = Self("joinSomeone", default: .init(.j, modifiers: [.control, .option]))
}
