import AndonKit
import Combine
import Foundation

/// The team as this Mac sees it. Views observe it; every change is also handed to the notification planner.
@MainActor
final class TeamStore: ObservableObject {
    @Published private(set) var state: TeamState?
    @Published private(set) var connection: ConnectionState = .signedOut
    @Published private(set) var lastProblem: String?

    /// Called with the state before and after every change, including a reconnect's fresh hello.
    var onStateChange: ((TeamState?, TeamState) -> Void)?
    var onUnauthorised: (() -> Void)?

    private let realtime: RealtimeClient
    /// The last state seen, kept across reconnects so anything that happened while asleep is still announced.
    private var lastKnownState: TeamState?
    /// Your light as you've just set it, shown here (over anything the server says) until it has been sent.
    private var localLight: Light?
    /// Your light as the server last sent it, which a change that turns out to be nothing gives way to.
    private var serverLight: Light?

    init(realtime: RealtimeClient) {
        self.realtime = realtime
        realtime.onMessage = { [weak self] message in self?.apply(message) }
        realtime.onConnectionChange = { [weak self] connection in self?.connection = connection }
        realtime.onUnauthorised = { [weak self] in self?.onUnauthorised?() }
    }

    func start(_ session: AccountSession) {
        realtime.connect(session)
    }

    func stop() {
        realtime.disconnect()
        state = nil
        lastKnownState = nil
        localLight = nil
        serverLight = nil
    }

    var yourLight: Light? {
        guard let state else { return nil }
        return state.light(for: state.you)
    }

    /// Shows a change to your light at once, before it's sent.
    func showYourLight(_ light: Light) {
        localLight = light
        guard let state else { return }
        replaceState(state.applying(.light(light)))
    }

    /// The change has been sent: the server's word counts again.
    func settleYourLight() {
        localLight = nil
    }

    /// The change came to nothing, so it isn't sent: show your light as the server last sent it. Never a snapshot from
    /// before the change, since the server may have moved it meanwhile (an item dismissed, a join ended).
    func discardYourLightChange(fallback: Light) {
        localLight = nil
        guard let state else { return }
        replaceState(state.applying(.light(serverLight ?? fallback)))
    }

    func send(_ message: ClientMessage) {
        guard case let .failure(error) = realtime.send(message) else { return }
        lastProblem = error.message
    }

    func clearProblem() {
        lastProblem = nil
    }

    private func apply(_ message: ServerMessage) {
        switch message {
        case let .hello(hello):
            serverLight = hello.lights.first { $0.memberId == hello.you }
            replaceState(withLocalLight(TeamState(hello: hello)))
        case let .error(_, problem):
            lastProblem = problem
        case .light, .items, .presence, .member, .memberRemoved, .follows, .unknown:
            guard let state else { return }
            if case let .light(light) = message, light.memberId == state.you {
                serverLight = light
            }
            replaceState(withLocalLight(state.applying(message)))
        }
    }

    private func withLocalLight(_ newState: TeamState) -> TeamState {
        guard let localLight, localLight.memberId == newState.you else { return newState }
        return newState.applying(.light(localLight))
    }

    private func replaceState(_ newState: TeamState) {
        let previous = lastKnownState
        state = newState
        lastKnownState = newState
        onStateChange?(previous, newState)
    }
}
