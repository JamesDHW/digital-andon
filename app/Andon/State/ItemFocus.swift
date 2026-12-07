import AndonKit
import Combine
import Foundation

/// Which of your work items has keyboard focus, and the light you asked for that some of them stopped.
/// Asking for a light below an item double-flashes the items in the way, then keeps the first one highlighted: ↑↓ move,
/// ↩ dismisses and moves on. Once every item that was in the way is gone, the light you asked for goes through.
@MainActor
final class ItemFocus: ObservableObject {
    @Published private(set) var selectedID: Int?
    /// The light waiting on `blockingIDs` being dismissed.
    @Published private(set) var pendingColour: Colour?
    @Published private(set) var blockingIDs: [Int] = []
    /// On during each blink of the double flash.
    @Published private(set) var isBlinking = false

    /// Called with the light you asked for, and your items without the ones just dismissed.
    var onUnblocked: (_ colour: Colour, _ remaining: [Item]) -> Void = { _, _ in }

    private var blinkTask: Task<Void, Never>?
    private var watch: AnyCancellable?

    init(teamStore: TeamStore) {
        watch = teamStore.$state
            .receive(on: RunLoop.main)
            .sink { [weak self] state in self?.itemsChanged(state?.yourItems ?? []) }
    }

    var isResolving: Bool { pendingColour != nil }

    /// Every attempt flashes again, so a second press is never silent.
    func block(_ colour: Colour, by items: [Item]) {
        pendingColour = colour
        blockingIDs = items.map(\.id)
        selectedID = items.first?.id
        blink()
    }

    func cancel() {
        blinkTask?.cancel()
        pendingColour = nil
        blockingIDs = []
        isBlinking = false
        selectedID = nil
    }

    func select(_ itemID: Int?) {
        selectedID = itemID
    }

    /// ↑↓ through your items. False when ↑ goes past the first, so the page can move focus back to the text field.
    func move(by offset: Int, in items: [Item]) -> Bool {
        guard let index = items.firstIndex(where: { $0.id == selectedID }) else {
            selectedID = items.first?.id
            return !items.isEmpty
        }
        let next = index + offset
        guard items.indices.contains(next) else { return offset > 0 }
        selectedID = items[next].id
        return true
    }

    /// An item was dismissed here: focus moves on at once, to the next item in the way if there is one, without
    /// waiting for the server.
    func dismissed(_ itemID: Int, remaining: [Item]) {
        let position = blockingIDs.firstIndex(of: itemID)
        blockingIDs.removeAll { $0 == itemID }
        if isResolving && blockingIDs.isEmpty {
            return finish(remaining)
        }
        guard selectedID == itemID else { return }
        selectedID = nextSelection(after: position, remaining: remaining)
    }

    func highlight(of item: Item, showsSelection: Bool) -> ItemHighlight {
        if isBlinking && blockingIDs.contains(item.id) { return .blink }
        let isSelected = item.id == selectedID && (showsSelection || isResolving)
        return isSelected ? .selected : .none
    }

    private func nextSelection(after position: Int?, remaining: [Item]) -> Int? {
        guard isResolving else { return remaining.first?.id }
        guard let position, blockingIDs.indices.contains(position) else { return blockingIDs.first }
        return blockingIDs[position]
    }

    private func itemsChanged(_ items: [Item]) {
        let open = Set(items.map(\.id))
        if let selectedID, !open.contains(selectedID) {
            self.selectedID = nil
        }
        guard isResolving else { return }
        blockingIDs = blockingIDs.filter(open.contains)
        if blockingIDs.isEmpty {
            return finish(items)
        }
        if selectedID == nil {
            selectedID = blockingIDs.first
        }
    }

    private func finish(_ remaining: [Item]) {
        guard let colour = pendingColour else { return }
        cancel()
        onUnblocked(colour, remaining)
    }

    /// Two quick blinks of every item in the way, then the first stays highlighted.
    private func blink() {
        blinkTask?.cancel()
        blinkTask = Task { [weak self] in
            for _ in 0..<AppConstants.itemBlinkCount {
                self?.isBlinking = true
                try? await Task.sleep(nanoseconds: AppConstants.itemBlinkOnNanoseconds)
                self?.isBlinking = false
                try? await Task.sleep(nanoseconds: AppConstants.itemBlinkOffNanoseconds)
                guard !Task.isCancelled else { return }
            }
        }
    }
}

/// How an item is drawn while you're dismissing your way to a lower light.
enum ItemHighlight {
    case none
    /// One of the quick blinks: every item in the way.
    case blink
    /// Has keyboard focus: ↩ dismisses it.
    case selected
}
