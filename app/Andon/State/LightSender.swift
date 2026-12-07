import AndonKit
import Foundation

/// Your light changes on your own screen the moment you change it, but only reaches everyone else once it has
/// settled for a few seconds. Stepping Blocked ↓ ↓ is sent as one change, nobody is notified about a colour you only
/// passed through, and landing back where you started sends nothing.
@MainActor
final class LightSender {
    private let teamStore: TeamStore
    private var sendTask: Task<Void, Never>?
    /// Your light as the team last saw it, before the change waiting to be sent.
    private var lightBeforeChange: Light?

    init(teamStore: TeamStore) {
        self.teamStore = teamStore
    }

    /// Changes the light you chose; everyone sees the higher of it and your items. `raisedTo` overrides your items'
    /// colour when some have just been dismissed and the server hasn't said so yet.
    func pull(_ colour: Colour) {
        pull(colour, raisedTo: itemColour)
    }

    func pull(_ colour: Colour, raisedTo: Colour?) {
        change { light in light.pulled(colour, raisedTo: raisedTo, atMilliseconds: Self.nowInMilliseconds) }
    }

    /// Off hides you from everyone's menu bar; switching back on makes you Clear.
    func toggleOff() {
        let raisedTo = itemColour
        change { light in light.pulled(light.chosenColour == .off ? .green : .off, raisedTo: raisedTo, atMilliseconds: Self.nowInMilliseconds) }
    }

    func setStatus(_ status: String) {
        change { light in light.withStatus(status) }
    }

    /// Puts your light back as it was (after unlocking the screen) and sends it straight away.
    func restore(_ light: Light) {
        let raisedTo = itemColour
        change { current in current.pulled(light.chosenColour, raisedTo: raisedTo, atMilliseconds: Self.nowInMilliseconds).withStatus(light.status ?? "") }
        sendNow()
    }

    /// Sends straight away, e.g. when the app quits mid-delay.
    func sendNow() {
        sendTask?.cancel()
        sendTask = nil
        guard let before = lightBeforeChange, let light = teamStore.yourLight else { return }
        lightBeforeChange = nil
        let isUnchanged = light.chosenColour == before.chosenColour && light.status == before.status
        if isUnchanged {
            teamStore.settleYourLight(showing: before)
            return
        }
        teamStore.settleYourLight(showing: nil)
        teamStore.send(.pull(light.chosenColour, status: light.status))
    }

    private func change(_ transform: (Light) -> Light) {
        guard let light = teamStore.yourLight else { return }
        if lightBeforeChange == nil {
            lightBeforeChange = light
        }
        teamStore.showYourLight(transform(light))
        scheduleSend()
    }

    private func scheduleSend() {
        sendTask?.cancel()
        sendTask = Task { [weak self] in
            try? await Task.sleep(nanoseconds: UInt64(AppConstants.lightSendDelaySeconds * 1_000_000_000))
            guard !Task.isCancelled else { return }
            self?.sendNow()
        }
    }

    private var itemColour: Colour? { teamStore.state?.yourHighestItemColour }

    private static var nowInMilliseconds: Double { Date().timeIntervalSince1970 * 1000 }
}
