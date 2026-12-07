import Combine

/// Which page the menu bar popover is showing. Everything lives in the one popover hanging from the icon:
/// the team, your context, the join picker, who you follow and settings.
enum DropdownPage: Equatable {
    case team
    /// `returnsToTeam` when opened from the team page, so cancelling goes back there rather than closing.
    case context(returnsToTeam: Bool)
    /// What you're waiting on. `isGoingGreen` when you tried to go Clear with items still open.
    case items(returnsToTeam: Bool, isGoingGreen: Bool)
    case join
    case following
    case settings
}

@MainActor
final class DropdownNavigation: ObservableObject {
    @Published var page: DropdownPage = .team
    /// Counts openings of the popover, so expanded context goes back to two lines each time it opens.
    @Published private(set) var openings = 0

    func opened() {
        openings += 1
    }
}
