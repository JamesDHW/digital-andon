import XCTest
@testable import AndonKit

final class ItemsTests: XCTestCase {
    private let priya = MemberID(rawValue: "priya")

    func testDecodesAnItemsMessageAndReplacesThatPersonsList() throws {
        let json = #"{"type":"items","memberId":"priya","items":[{"id":7,"memberId":"priya","colour":"red","text":"Staging is down","key":null,"source":"app","createdAt":5}]}"#
        let message = try ServerMessage.decode(json).get()
        let item = Item(id: 7, memberId: priya, colour: .red, text: "Staging is down", createdAt: 5)
        XCTAssertEqual(message, .items(memberID: priya, items: [item]))

        let state = Fixtures.team([Fixtures.light("Priya", .red, since: 1)]).applying(message)
        XCTAssertEqual(state.items(of: priya), [item])
        XCTAssertEqual(state.applying(.items(memberID: priya, items: [])).items(of: priya), [])
        XCTAssertEqual(state.applying(.memberRemoved(priya)).items(of: priya), [])
    }

    func testAHelloFromAnOlderServerHasNoItems() {
        XCTAssertEqual(Fixtures.helloState().items, [:])
    }

    func testSortsMostBlockingFirstThenOldest() {
        let review = Item(id: 1, memberId: priya, colour: .amber, text: "Review", createdAt: 1)
        let staging = Item(id: 2, memberId: priya, colour: .red, text: "Staging", createdAt: 2)
        let access = Item(id: 3, memberId: priya, colour: .amber, text: "Access", createdAt: 3)
        XCTAssertEqual(Item.sorted([access, review, staging]), [staging, review, access])
        XCTAssertEqual(Item.highestColour([access, review]), .amber)
        XCTAssertNil(Item.highestColour([]))
    }

    func testYourLightIsTheHigherOfYourOwnAndYourItemsAndOffStaysOff() {
        XCTAssertEqual(Item.effectiveColour(.green, raisedTo: .amber), .amber)
        XCTAssertEqual(Item.effectiveColour(.red, raisedTo: .amber), .red)
        XCTAssertEqual(Item.effectiveColour(.off, raisedTo: .red), .off)
        XCTAssertEqual(Item.effectiveColour(.amber, raisedTo: nil), .amber)
    }

    func testOnlyMoreUrgentItemsBlockALightAndOffIsAlwaysAllowed() {
        let review = Item(id: 1, memberId: priya, colour: .amber, text: "Review", createdAt: 1)
        let staging = Item(id: 2, memberId: priya, colour: .red, text: "Staging", createdAt: 2)
        XCTAssertEqual(Item.blocking([review, staging], from: .green), [staging, review])
        XCTAssertEqual(Item.blocking([review, staging], from: .amber), [staging])
        XCTAssertEqual(Item.blocking([review, staging], from: .red), [])
        XCTAssertEqual(Item.blocking([review, staging], from: .off), [])
    }

    func testStepsTheLightYouChoseWhileAnItemHoldsWhatEveryoneSees() {
        let red = Fixtures.light("Priya", .red, since: 1, status: "Staging is down")
        let lowered = red.pulled(.amber, raisedTo: .red, atMilliseconds: 10)
        XCTAssertEqual(lowered.colour, .red)
        XCTAssertEqual(lowered.chosenColour, .amber)
        XCTAssertEqual(lowered.since, 1)
        XCTAssertTrue(lowered.isHeldByItem)

        let green = lowered.pulled(.green, raisedTo: .red, atMilliseconds: 20)
        XCTAssertEqual(green.colour, .red)
        XCTAssertNil(green.status)
        XCTAssertEqual(green.pulled(.green, raisedTo: .red, atMilliseconds: 30), green)
    }

    func testChoosingClearAgainOnceTheItemIsGoneShowsClear() {
        let heldUp = Light(memberId: priya, colour: .amber, status: "Pairing", since: 1, ownColour: .green)
        let cleared = heldUp.pulled(.green, raisedTo: nil, atMilliseconds: 10)
        XCTAssertEqual(cleared.colour, .green)
        XCTAssertEqual(cleared.chosenColour, .green)
        XCTAssertFalse(cleared.isHeldByItem)
        XCTAssertEqual(cleared.since, 10)
        XCTAssertEqual(cleared.status, "Pairing")
    }

    func testEncodesItemMessagesInTheShapeTheServerValidates() throws {
        XCTAssertEqual(try sent(.addItem(.amber, text: "Review on #12")), SentItemCommand(type: "addItem", id: nil, colour: "amber", text: "Review on #12"))
        XCTAssertEqual(try sent(.updateItem(id: 7, colour: .red, text: "Now urgent")), SentItemCommand(type: "updateItem", id: 7, colour: "red", text: "Now urgent"))
        XCTAssertEqual(try sent(.dismissItem(id: 7)), SentItemCommand(type: "dismissItem", id: 7, colour: nil, text: nil))
        XCTAssertEqual(try sent(.dismissItems), SentItemCommand(type: "dismissItems", id: nil, colour: nil, text: nil))
    }

    private func sent(_ message: ClientMessage) throws -> SentItemCommand {
        try JSONDecoder().decode(SentItemCommand.self, from: Data(try message.encoded().get().utf8))
    }
}

private struct SentItemCommand: Decodable, Equatable {
    let type: String
    let id: Int?
    let colour: String?
    let text: String?
}
