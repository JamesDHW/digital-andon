import AndonKit
import AppKit

/// Keeps Digital Andon somewhere it can update itself. A standard account can't change apps in /Applications, so
/// there it offers to move to the person's own ~/Applications; a copy left behind hands over to the moved one.
enum AppRelocator {
    /// What to do from where this copy is running. Admins in /Applications, and anyone in ~/Applications, stay put.
    static func currentAction() -> InstallLocation.Action {
        let fileManager = FileManager.default
        let app = Bundle.main.bundleURL
        let homeApplications = fileManager.homeDirectoryForCurrentUser.appendingPathComponent("Applications", isDirectory: true)
        let homeCopy = homeApplications.appendingPathComponent(app.lastPathComponent, isDirectory: true)
        return InstallLocation.action(
            app: app,
            homeApplications: homeApplications,
            canWriteToAppFolder: fileManager.isWritableFile(atPath: app.deletingLastPathComponent().path),
            hasCopyInHomeApplications: fileManager.fileExists(atPath: homeCopy.path)
        )
    }

    /// At launch. Returns true when this copy is about to quit, so nothing else gets set up.
    @MainActor
    static func relocateIfNeeded() -> Bool {
        switch currentAction() {
        case .stay:
            return false
        case let .openCopy(copy):
            relaunch(from: copy)
            return true
        case let .offerMove(destination):
            return offerMove(to: destination)
        }
    }

    /// Asks first, then copies itself into ~/Applications and reopens from there. True when it's relaunching.
    @MainActor
    @discardableResult
    static func offerMove(to destination: URL) -> Bool {
        NSApp.activate()
        let question = NSAlert()
        question.messageText = "Move Digital Andon to your Applications folder?"
        question.informativeText = "Your account can't change apps in this folder, so Digital Andon can't update itself here. In your own Applications folder it keeps itself up to date without needing an admin. Your sign-in and settings come with it."
        question.addButton(withTitle: "Move")
        question.addButton(withTitle: "Not Now")
        guard question.runModal() == .alertFirstButtonReturn else { return false }

        let copied = tryCatch(.unexpected) {
            try FileManager.default.createDirectory(at: destination.deletingLastPathComponent(), withIntermediateDirectories: true)
            try FileManager.default.copyItem(at: Bundle.main.bundleURL, to: destination)
        }
        if case let .failure(error) = copied {
            showMoveFailure(error)
            return false
        }
        relaunch(from: destination)
        return true
    }

    /// Opens the other copy and quits this one. If that copy is already running, this one just quits.
    @MainActor
    private static func relaunch(from copy: URL) {
        let others = NSRunningApplication.runningApplications(withBundleIdentifier: Bundle.main.bundleIdentifier ?? "")
            .filter { $0 != NSRunningApplication.current }
        guard others.isEmpty else { return NSApp.terminate(nil) }
        let configuration = NSWorkspace.OpenConfiguration()
        configuration.createsNewApplicationInstance = true
        NSWorkspace.shared.openApplication(at: copy, configuration: configuration) { _, _ in
            Task { @MainActor in NSApp.terminate(nil) }
        }
    }

    @MainActor
    private static func showMoveFailure(_ error: AndonError) {
        let failure = NSAlert()
        failure.messageText = "Digital Andon couldn't move itself"
        failure.informativeText = "\(error.message)\n\nYou can drag it into the Applications folder in your home folder yourself."
        failure.runModal()
    }
}
