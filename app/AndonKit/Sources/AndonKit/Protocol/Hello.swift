import Foundation

/// The full team state the server sends on every (re)connect.
public struct Hello: Codable, Equatable, Sendable {
    public let you: MemberID
    public let members: [Member]
    public let lights: [Light]
    /// Every open item on the team. Older servers don't send any.
    public let items: [Item]
    public let follows: [MemberID]
    public let online: [MemberID]
    public let serverTime: Double

    private enum CodingKeys: String, CodingKey {
        case you, members, lights, items, follows, online, serverTime
    }

    public init(you: MemberID, members: [Member], lights: [Light], items: [Item] = [], follows: [MemberID], online: [MemberID], serverTime: Double) {
        self.you = you
        self.members = members
        self.lights = lights
        self.items = items
        self.follows = follows
        self.online = online
        self.serverTime = serverTime
    }

    public init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        self.init(
            you: try container.decode(MemberID.self, forKey: .you),
            members: try container.decode([Member].self, forKey: .members),
            lights: try container.decode([Light].self, forKey: .lights),
            items: try container.decodeIfPresent([Item].self, forKey: .items) ?? [],
            follows: try container.decode([MemberID].self, forKey: .follows),
            online: try container.decode([MemberID].self, forKey: .online),
            serverTime: try container.decode(Double.self, forKey: .serverTime)
        )
    }
}
