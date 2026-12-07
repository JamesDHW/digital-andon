import AndonKit
import SwiftUI

/// ⌃⌥I: type what you're waiting on and press ↩. It starts Disrupted; click the colour for Blocked. Below are all your
/// open items, each editable and dismissable. Opened by trying to go Clear, it leads with "Dismiss all and go green".
struct ItemsPromptView: View {
    let items: [Item]
    let isGoingGreen: Bool
    let flashingItemID: Int?
    let actions: AndonActions
    let onCancel: () -> Void

    @State private var newText = ""
    @State private var newColour = Item.defaultColour
    @FocusState private var isNewItemFocused: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if isGoingGreen && !items.isEmpty {
                goGreenPrompt
            }
            HStack(spacing: 10) {
                ItemColourToggle(colour: $newColour)
                TextField("What are you waiting on?", text: $newText)
                    .textFieldStyle(.plain)
                    .font(.system(size: 16))
                    .focused($isNewItemFocused)
                    .onSubmit(add)
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 8)
            .background(RoundedRectangle(cornerRadius: 9, style: .continuous).fill(Color.primary.opacity(0.06)))
            .overlay(RoundedRectangle(cornerRadius: 9, style: .continuous).strokeBorder(Color.primary.opacity(0.14)))
            HStack(spacing: 10) {
                Text("Your context says what you're doing; items say what you're waiting on.").foregroundStyle(.secondary)
                Spacer()
                KeyHint(key: "esc", action: "close")
                KeyHint(key: "↩", action: "add")
            }
            .font(.system(size: 11))
            if !items.isEmpty {
                Divider()
                ScrollView {
                    VStack(alignment: .leading, spacing: 4) {
                        ForEach(items) { item in
                            ItemEditorRow(item: item, isFlashing: item.id == flashingItemID, actions: actions)
                        }
                    }
                }
                .frame(maxHeight: AppConstants.itemsMaxHeight)
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
        .onAppear { isNewItemFocused = !isGoingGreen }
        .onExitCommand(perform: onCancel)
    }

    /// Going Clear never drops what you're waiting on by accident: ↩ dismisses them all and goes green, esc keeps them.
    private var goGreenPrompt: some View {
        let holdingColour = Item.highestColour(items) ?? .amber
        return VStack(alignment: .leading, spacing: 8) {
            Text("You're still waiting on \(items.count == 1 ? "1 thing" : "\(items.count) things").")
                .font(.system(size: 13, weight: .semibold))
            Button(action: actions.dismissAllAndGoGreen) {
                Text("Dismiss all and go green").frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .tint(LightStyle.colour(holdingColour))
            .keyboardShortcut(.defaultAction)
            .help("Your light can't go below \(LightStyle.name(holdingColour)) while these are open")
        }
    }

    private func add() {
        actions.addItem(newColour, text: newText)
        newText = ""
        newColour = Item.defaultColour
    }
}
