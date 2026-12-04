import XCTest
@testable import AndonKit

final class InstallLocationTests: XCTestCase {
    private let systemCopy = URL(fileURLWithPath: "/Applications/Digital Andon.app", isDirectory: true)
    private let homeApplications = URL(fileURLWithPath: "/Users/lewis/Applications", isDirectory: true)
    private let homeCopy = URL(fileURLWithPath: "/Users/lewis/Applications/Digital Andon.app", isDirectory: true)

    func testStaysWhereverItCanUpdateItself() {
        XCTAssertEqual(InstallLocation.action(app: systemCopy, homeApplications: homeApplications, canWriteToAppFolder: true, hasCopyInHomeApplications: false), .stay)
        XCTAssertEqual(InstallLocation.action(app: homeCopy, homeApplications: homeApplications, canWriteToAppFolder: true, hasCopyInHomeApplications: true), .stay)
    }

    func testOffersAStandardAccountAMoveToTheirOwnApplicationsFolder() {
        XCTAssertEqual(
            InstallLocation.action(app: systemCopy, homeApplications: homeApplications, canWriteToAppFolder: false, hasCopyInHomeApplications: false),
            .offerMove(to: homeCopy)
        )
    }

    func testACopyLeftBehindHandsOverToTheMovedOne() {
        XCTAssertEqual(
            InstallLocation.action(app: systemCopy, homeApplications: homeApplications, canWriteToAppFolder: false, hasCopyInHomeApplications: true),
            .openCopy(homeCopy)
        )
    }

    func testNeverOffersToMoveTheMovedCopyOntoItself() {
        XCTAssertEqual(InstallLocation.action(app: homeCopy, homeApplications: homeApplications, canWriteToAppFolder: false, hasCopyInHomeApplications: true), .stay)
    }
}
