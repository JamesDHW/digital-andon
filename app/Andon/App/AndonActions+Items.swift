import AndonKit

/// What you're waiting on: added with ⌃⌥I, edited and dismissed from the popover.
extension AndonActions {
    /// ⌃⌥I: what you're waiting on, in the popover hanging from the menu bar icon.
    func editItems() {
        guard teamStore.yourLight != nil else { return }
        showDropdown(.items(returnsToTeam: isDropdownShown(), isGoingGreen: false))
    }

    func editItemsFromDropdown() {
        showDropdown(.items(returnsToTeam: true, isGoingGreen: false))
    }

    func addItem(_ colour: Colour, text: String) {
        guard Light.normalisedStatus(text) != nil else { return }
        teamStore.send(.addItem(colour, text: text))
    }

    func updateItem(_ item: Item, colour: Colour, text: String) {
        guard Light.normalisedStatus(text) != nil else { return }
        teamStore.send(.updateItem(id: item.id, colour: colour, text: text))
    }

    func dismissItem(_ item: Item) {
        teamStore.send(.dismissItem(id: item.id))
    }

    /// The one deliberate step from "still waiting on things" to Clear.
    func dismissAllAndGoGreen() {
        teamStore.send(.dismissItems)
        sender.pull(.green)
        sender.sendNow()
        closeDropdown()
    }
}
