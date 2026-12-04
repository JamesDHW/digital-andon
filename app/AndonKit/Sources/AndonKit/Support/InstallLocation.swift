import Foundation

/// Where the app should run from so it can always update itself. Updating replaces the app inside its folder, which
/// needs write access to that folder: fine for admins in /Applications and for anyone in their own ~/Applications,
/// but not for a standard account in /Applications (being in sudoers doesn't count). Such a person is offered a move
/// to their own Applications folder, and a copy left behind hands over to the moved one.
public enum InstallLocation {
    public enum Action: Equatable, Sendable {
        /// It can update itself where it is.
        case stay
        /// A copy already lives in your own Applications folder: open that one and quit this one.
        case openCopy(URL)
        /// Offer to move it to your own Applications folder.
        case offerMove(to: URL)
    }

    public static func action(app: URL, homeApplications: URL, canWriteToAppFolder: Bool, hasCopyInHomeApplications: Bool) -> Action {
        if canWriteToAppFolder { return .stay }
        let destination = homeApplications.appendingPathComponent(app.lastPathComponent, isDirectory: true)
        let isAlreadyThere = app.standardizedFileURL.path == destination.standardizedFileURL.path
        if isAlreadyThere { return .stay }
        if hasCopyInHomeApplications { return .openCopy(destination) }
        return .offerMove(to: destination)
    }
}
