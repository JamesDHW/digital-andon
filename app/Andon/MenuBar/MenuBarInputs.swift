import AndonKit

/// The latest values the menu bar is drawn from, kept so the clock can recompute the model on its own.
struct MenuBarInputs {
    let state: TeamState?
    let connection: ConnectionState
}
