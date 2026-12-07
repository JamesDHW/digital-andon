import Foundation

extension Light {
    public static let statusMaxLength = 4096

    /// The same rule as the server's pullCord: you change the light you chose, and everyone sees the higher of it and
    /// your items (`raisedTo`). A new colour there starts a new period. Your status stays with you through amber, red and
    /// off but clears when you go back to green yourself. Applied locally the moment you change your light.
    public func pulled(_ newColour: Colour, raisedTo: Colour? = nil, atMilliseconds now: Double) -> Light {
        guard newColour != chosenColour else { return self }
        let shown = Item.effectiveColour(newColour, raisedTo: raisedTo)
        return Light(
            memberId: memberId,
            colour: shown,
            status: newColour == .green ? nil : status,
            since: shown == colour ? since : now,
            helping: newColour.endsJoin ? nil : helping,
            ownColour: shown == newColour ? nil : newColour
        )
    }

    /// A status can be set on any colour; blank clears it.
    public func withStatus(_ rawStatus: String) -> Light {
        Light(memberId: memberId, colour: colour, status: Self.normalisedStatus(rawStatus), since: since, helping: helping, ownColour: ownColour)
    }

    public static func normalisedStatus(_ rawStatus: String) -> String? {
        let lines = rawStatus.split(omittingEmptySubsequences: false, whereSeparator: \.isNewline)
        let text = lines.map { $0.split(whereSeparator: \.isWhitespace).joined(separator: " ") }
            .joined(separator: "\n").trimmingCharacters(in: .newlines)
        guard !text.isEmpty else { return nil }
        return String(text.prefix(statusMaxLength))
    }
}
