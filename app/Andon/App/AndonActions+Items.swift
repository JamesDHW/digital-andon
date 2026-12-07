import AndonKit

/// What you're waiting on: added with ⌃⌥I, edited and dismissed from the popover.
extension AndonActions {
    /// ⌃⌥I: what you're waiting on, in the popover hanging from the menu bar icon.
    func editItems() {
        guard teamStore.yourLight != nil else { return }
        showDropdown(.items(returnsToTeam: isDropdownShown()))
    }

    func editItemsFromDropdown() {
        showDropdown(.items(returnsToTeam: true))
    }

    func addItem(_ colour: Colour, text: String) {
        guard Light.normalisedStatus(text) != nil else { return }
        teamStore.send(.addItem(colour, text: text))
    }

    func updateItem(_ item: Item, colour: Colour, text: String) {
        guard Light.normalisedStatus(text) != nil else { return }
        teamStore.send(.updateItem(id: item.id, colour: colour, text: text))
    }

    /// Focus moves on straight away; if this was the last item in the way of the light you asked for, it goes through.
    func dismissItem(_ item: Item) {
        teamStore.send(.dismissItem(id: item.id))
        itemFocus.dismissed(item.id, remaining: yourItems.filter { $0.id != item.id })
    }

    /// ↩ on the item with keyboard focus.
    func dismissSelectedItem() {
        guard let selected = yourItems.first(where: { $0.id == itemFocus.selectedID }) else { return }
        dismissItem(selected)
    }
}
