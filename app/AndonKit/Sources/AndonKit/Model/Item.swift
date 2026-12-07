import Foundation

/// Something a person is waiting on: added by hand with ⌃⌥I, or by one of their own automations under a key.
/// Amber means it slows them down, red that it stops them. Their light shows the higher of their own and their items.
public struct Item: Codable, Equatable, Identifiable, Sendable {
    public let id: Int
    public let memberId: MemberID
    public let colour: Colour
    public let text: String
    /// Set by automations; nil for items added by hand.
    public let key: String?
    /// "app", or the name of the token that added it.
    public let source: String
    public let createdAt: Double

    public init(id: Int, memberId: MemberID, colour: Colour, text: String, key: String? = nil, source: String = "app", createdAt: Double) {
        self.id = id
        self.memberId = memberId
        self.colour = colour
        self.text = text
        self.key = key
        self.source = source
        self.createdAt = createdAt
    }

    public var isFromAutomation: Bool { source != "app" }

    /// Most blocking first, then the one that has waited longest: the same order as the server.
    public static func sorted(_ items: [Item]) -> [Item] {
        items.sorted { first, second in
            if first.colour != second.colour { return Severity(of: first.colour) < Severity(of: second.colour) }
            if first.createdAt != second.createdAt { return first.createdAt < second.createdAt }
            return first.id < second.id
        }
    }

    public static func highestColour(_ items: [Item]) -> Colour? {
        sorted(items).first?.colour
    }

    /// The higher of the light you set and your items. Off stays off: items never switch anyone on.
    public static func effectiveColour(_ own: Colour, raisedTo: Colour?) -> Colour {
        guard let raisedTo, own != .off else { return own }
        return Severity(of: raisedTo) < Severity(of: own) ? raisedTo : own
    }

    /// The items that stop you showing `colour`: everything more urgent than it. Off is always allowed, since items
    /// never switch anyone on. Most blocking first.
    public static func blocking(_ items: [Item], from colour: Colour) -> [Item] {
        guard colour != .off else { return [] }
        return sorted(items).filter { Severity(of: $0.colour) < Severity(of: colour) }
    }

    /// New items start Disrupted; clicking the colour flips between Disrupted and Blocked.
    public static let defaultColour: Colour = .amber

    public static func toggled(_ colour: Colour) -> Colour {
        colour == .red ? .amber : .red
    }
}
