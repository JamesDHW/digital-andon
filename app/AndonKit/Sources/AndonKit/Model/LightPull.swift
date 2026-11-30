import Foundation

extension Light {
    public static let statusMaxLength = 4096

    /// The same rule as the server's pullCord: a new colour starts a new period, and your status stays with you
    /// through amber, red and off but clears when you go back to green. Applied locally the moment you change your light.
    public func pulled(_ newColour: Colour, atMilliseconds now: Double) -> Light {
        if newColour == colour {
            return self
        }
        return Light(memberId: memberId, colour: newColour, status: newColour == .green ? nil : status, since: now, helping: newColour.endsJoin ? nil : helping)
    }

    /// A status can be set on any colour; blank clears it.
    public func withStatus(_ rawStatus: String) -> Light {
        Light(memberId: memberId, colour: colour, status: Self.normalisedStatus(rawStatus), since: since, helping: helping)
    }

    public static func normalisedStatus(_ rawStatus: String) -> String? {
        let lines = rawStatus.split(omittingEmptySubsequences: false, whereSeparator: \.isNewline)
        let text = lines.map { $0.split(whereSeparator: \.isWhitespace).joined(separator: " ") }
            .joined(separator: "\n").trimmingCharacters(in: .newlines)
        guard !text.isEmpty else { return nil }
        return String(text.prefix(statusMaxLength))
    }
}
