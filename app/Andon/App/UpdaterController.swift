import Foundation
import Sparkle

/// Sparkle checks the appcast daily and offers updates. Without a feed URL (local builds) it stays off. Where this
/// account can't replace the app (a standard account in /Applications), checking offers to move the app instead, and
/// background checks are skipped rather than offering an update that would only fail.
@MainActor
final class UpdaterController {
    let isConfigured: Bool
    private let delegate: UpdaterDelegate
    private let controller: SPUStandardUpdaterController

    init(isConfigured: Bool) {
        let delegate = UpdaterDelegate()
        self.isConfigured = isConfigured
        self.delegate = delegate
        self.controller = SPUStandardUpdaterController(startingUpdater: isConfigured, updaterDelegate: delegate, userDriverDelegate: nil)
    }

    func checkForUpdates() {
        guard isConfigured else { return }
        if case let .offerMove(destination) = AppRelocator.currentAction() {
            AppRelocator.offerMove(to: destination)
            return
        }
        controller.checkForUpdates(nil)
    }
}

/// Sparkle holds its delegate weakly, so UpdaterController keeps this alive.
final class UpdaterDelegate: NSObject, SPUUpdaterDelegate {
    func updater(_ updater: SPUUpdater, mayPerform updateCheck: SPUUpdateCheck) throws {
        guard updateCheck == .updatesInBackground, AppRelocator.currentAction() != .stay else { return }
        throw NSError(domain: "DigitalAndon", code: 1, userInfo: [NSLocalizedDescriptionKey: "Digital Andon can't update itself from this folder."])
    }
}
