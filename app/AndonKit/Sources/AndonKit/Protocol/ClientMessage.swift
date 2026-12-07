import Foundation

public enum ClientMessage: Equatable, Sendable {
    /// Sends your whole light at once. The status is always sent, so a blank one clears it on the server.
    case pull(Colour, status: String?)
    case follow(MemberID)
    case unfollow(MemberID)
    /// Join someone Disrupted or Blocked; joining a helper joins the person they're with.
    case join(MemberID)
    /// Leave whoever you joined; your light goes back to what it was before.
    case leave
    /// Something you're waiting on. Your light rises to it if it's higher.
    case addItem(Colour, text: String)
    case updateItem(id: Int, colour: Colour, text: String)
    case dismissItem(id: Int)
    /// "Dismiss all and go green": sent just before your green.
    case dismissItems

    public func encoded() -> Result<String, AndonError> {
        tryCatch(.unexpected) { String(decoding: try JSONEncoder().encode(self), as: UTF8.self) }
    }
}

extension ClientMessage: Encodable {
    private enum CodingKeys: String, CodingKey {
        case type, colour, status, memberId, id, text
    }

    public func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        switch self {
        case let .pull(colour, status):
            try container.encode("pull", forKey: .type)
            try container.encode(colour, forKey: .colour)
            try container.encode(status ?? "", forKey: .status)
        case let .follow(memberID):
            try container.encode("follow", forKey: .type)
            try container.encode(memberID, forKey: .memberId)
        case let .unfollow(memberID):
            try container.encode("unfollow", forKey: .type)
            try container.encode(memberID, forKey: .memberId)
        case let .join(memberID):
            try container.encode("join", forKey: .type)
            try container.encode(memberID, forKey: .memberId)
        case .leave:
            try container.encode("leave", forKey: .type)
        case let .addItem(colour, text):
            try container.encode("addItem", forKey: .type)
            try container.encode(colour, forKey: .colour)
            try container.encode(text, forKey: .text)
        case let .updateItem(id, colour, text):
            try container.encode("updateItem", forKey: .type)
            try container.encode(id, forKey: .id)
            try container.encode(colour, forKey: .colour)
            try container.encode(text, forKey: .text)
        case let .dismissItem(id):
            try container.encode("dismissItem", forKey: .type)
            try container.encode(id, forKey: .id)
        case .dismissItems:
            try container.encode("dismissItems", forKey: .type)
        }
    }
}
