import AndonKit
import SwiftUI

/// ⌃⌥I: type what you're waiting on and press ↩. It starts Disrupted; click the colour for Blocked. Below are all your
/// work items, each editable: ↓ moves from the text field into the list, ↑↓ move through it, ↩ dismisses. Opened by
/// asking for a light your items don't allow, the items in the way flash and the first of them has focus.
struct ItemsPromptView: View {
    let items: [Item]
    @ObservedObject var focus: ItemFocus
    let actions: AndonActions
    let onCancel: () -> Void

    @State private var newText = ""
    @State private var newColour = Item.defaultColour
    @FocusState private var field: ItemsField?

    private enum ItemsField {
        case newItem
        case list
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if let pending = focus.pendingColour {
                Text("Dismiss the highlighted items to go \(LightStyle.name(pending)).")
                    .font(.system(size: 13, weight: .semibold))
            }
            newItemField
            HStack(alignment: .top, spacing: 10) {
                Text("Your context says what you're doing; work items say what you're waiting on.").foregroundStyle(.secondary)
                Spacer()
                VStack(alignment: .leading, spacing: 4) {
                    KeyHint(key: "↑↓", action: "move")
                    KeyHint(key: "↩", action: field == .list ? "dismiss" : "add")
                    KeyHint(key: "esc", action: "close")
                }
                .fixedSize()
            }
            .font(.system(size: 11))
            if !items.isEmpty {
                Divider()
                list
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
        .onAppear { DispatchQueue.main.async { field = focus.isResolving ? .list : .newItem } }
        .onChange(of: focus.isResolving) { _, isResolving in
            if isResolving { field = .list }
        }
        .onExitCommand(perform: onCancel)
    }

    private var newItemField: some View {
        HStack(spacing: 10) {
            ItemColourToggle(colour: $newColour)
            TextField("What are you waiting on?", text: $newText)
                .textFieldStyle(.plain)
                .font(.system(size: 16))
                .focused($field, equals: .newItem)
                .onSubmit(add)
                .onKeyPress(.downArrow) { enterList() }
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 8)
        .background(RoundedRectangle(cornerRadius: 9, style: .continuous).fill(Color.primary.opacity(0.06)))
        .overlay(RoundedRectangle(cornerRadius: 9, style: .continuous).strokeBorder(Color.primary.opacity(0.14)))
    }

    private var list: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 4) {
                ForEach(items) { item in
                    ItemEditorRow(item: item, highlight: focus.highlight(of: item, showsSelection: field == .list), actions: actions)
                }
            }
        }
        .frame(maxHeight: AppConstants.itemsMaxHeight)
        .focusable()
        .focusEffectDisabled()
        .focused($field, equals: .list)
        .onKeyPress(.upArrow) { moveInList(by: -1) }
        .onKeyPress(.downArrow) { moveInList(by: 1) }
        .onKeyPress(.return) {
            actions.dismissSelectedItem()
            return .handled
        }
    }

    private func enterList() -> KeyPress.Result {
        guard !items.isEmpty else { return .ignored }
        if focus.selectedID == nil {
            focus.select(items.first?.id)
        }
        field = .list
        return .handled
    }

    /// ↑ past the first item goes back to the text field.
    private func moveInList(by offset: Int) -> KeyPress.Result {
        if !focus.move(by: offset, in: items) {
            field = .newItem
        }
        return .handled
    }

    private func add() {
        actions.addItem(newColour, text: newText)
        newText = ""
        newColour = Item.defaultColour
    }
}
