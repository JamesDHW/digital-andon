import Foundation

/// Everything one member's app knows about the team. Replaced wholesale on every hello; patched by later messages.
public struct TeamState: Equatable, Sendable {
    public let you: MemberID
    public let members: [MemberID: Member]
    public let lights: [MemberID: Light]
    public let follows: [MemberID]
    public let online: Set<MemberID>
    /// Each person's open items.
    public let items: [MemberID: [Item]]

    public init(you: MemberID, members: [MemberID: Member], lights: [MemberID: Light], follows: [MemberID], online: Set<MemberID>, items: [MemberID: [Item]] = [:]) {
        self.you = you
        self.members = members
        self.lights = lights
        self.follows = follows
        self.online = online
        self.items = items
    }

    public init(hello: Hello) {
        self.init(
            you: hello.you,
            members: Dictionary(hello.members.map { ($0.id, $0) }, uniquingKeysWith: { _, latest in latest }),
            lights: Dictionary(hello.lights.map { ($0.memberId, $0) }, uniquingKeysWith: { _, latest in latest }),
            follows: hello.follows,
            online: Set(hello.online),
            items: Dictionary(grouping: hello.items, by: \.memberId)
        )
    }

    public var yourLight: Light? { lights[you] }

    public var yourself: Member? { members[you] }

    public func light(for memberID: MemberID) -> Light? {
        if let light = lights[memberID] { return light }
        return members[memberID].map(Light.initial(for:))
    }

    /// What they're waiting on, most blocking first.
    public func items(of memberID: MemberID) -> [Item] {
        Item.sorted(items[memberID] ?? [])
    }

    public var yourItems: [Item] { items(of: you) }

    /// The item colour your light can't go below, if you have any items.
    public var yourHighestItemColour: Colour? { Item.highestColour(yourItems) }

    public func isFollowing(_ memberID: MemberID) -> Bool {
        follows.contains(memberID)
    }

    /// Everyone who has joined this person, earliest first.
    public func helpers(of memberID: MemberID) -> [Member] {
        lights.values
            .filter { $0.helping == memberID }
            .sorted { $0.since < $1.since }
            .compactMap { members[$0.memberId] }
    }

    public func isHelped(_ memberID: MemberID) -> Bool {
        lights.values.contains { $0.helping == memberID }
    }

    /// A red that has waited ten minutes with nobody joining them.
    public func isBreathing(_ memberID: MemberID, at now: Date) -> Bool {
        guard let light = light(for: memberID) else { return false }
        return light.isBreathing(at: now) && !isHelped(memberID)
    }

    /// Who you've joined, if anyone.
    public var youAreHelping: MemberID? { light(for: you)?.helping }

    /// Applies one server message. A hello is handled by the caller, which replaces the whole state.
    public func applying(_ message: ServerMessage) -> TeamState {
        switch message {
        case let .hello(hello):
            return TeamState(hello: hello)
        case let .light(light):
            return copy(lights: lights.merging([light.memberId: light]) { _, latest in latest })
        case let .items(memberID, memberItems):
            return copy(items: items.merging([memberID: memberItems]) { _, latest in latest })
        case let .presence(memberID, isOnline):
            return copy(online: isOnline ? online.union([memberID]) : online.subtracting([memberID]))
        case let .member(member):
            return copy(members: members.merging([member.id: member]) { _, latest in latest })
        case let .memberRemoved(memberID):
            return copy(
                members: members.filter { $0.key != memberID },
                lights: lights.filter { $0.key != memberID },
                follows: follows.filter { $0 != memberID },
                online: online.subtracting([memberID]),
                items: items.filter { $0.key != memberID }
            )
        case let .follows(memberIDs):
            return copy(follows: memberIDs)
        case .error, .unknown:
            return self
        }
    }

    private func copy(
        members: [MemberID: Member]? = nil,
        lights: [MemberID: Light]? = nil,
        follows: [MemberID]? = nil,
        online: Set<MemberID>? = nil,
        items: [MemberID: [Item]]? = nil
    ) -> TeamState {
        TeamState(
            you: you,
            members: members ?? self.members,
            lights: lights ?? self.lights,
            follows: follows ?? self.follows,
            online: online ?? self.online,
            items: items ?? self.items
        )
    }
}
