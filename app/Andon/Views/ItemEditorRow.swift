import AndonKit
import SwiftUI

/// Click to flip between Disrupted (slows you down) and Blocked (stops you).
struct ItemColourToggle: View {
    @Binding var colour: Colour

    var body: some View {
        Button { colour = Item.toggled(colour) } label: {
            OwnLightMark(colour: colour, side: 18)
                .shadow(color: LightStyle.colour(colour).opacity(0.7), radius: 5)
                .frame(width: 24, height: 24)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(LightStyle.name(colour)))
        .help(colour == .red ? "Blocked: it stops you. Click for Disrupted." : "Disrupted: it slows you down. Click for Blocked.")
    }
}

/// One of your items: click the colour to flip it, edit the text and press ↩, or dismiss it.
struct ItemEditorRow: View {
    let item: Item
    let isFlashing: Bool
    let actions: AndonActions

    @State private var text: String

    init(item: Item, isFlashing: Bool, actions: AndonActions) {
        self.item = item
        self.isFlashing = isFlashing
        self.actions = actions
        _text = State(initialValue: item.text)
    }

    var body: some View {
        HStack(spacing: 8) {
            ItemColourToggle(colour: Binding(get: { item.colour }, set: { actions.updateItem(item, colour: $0, text: item.text) }))
            TextField("", text: $text)
                .textFieldStyle(.plain)
                .font(.system(size: 13))
                .onSubmit { actions.updateItem(item, colour: item.colour, text: text) }
            if item.isFromAutomation {
                Image(systemName: "gearshape.2").foregroundStyle(.secondary).help("Added by \(item.source)")
            }
            Button { actions.dismissItem(item) } label: {
                Image(systemName: "xmark.circle.fill").foregroundStyle(.secondary)
            }
            .buttonStyle(.plain)
            .help("Dismiss")
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 4)
        .background(ItemFlash(colour: item.colour, isFlashing: isFlashing))
        .onChange(of: item.text) { _, latest in text = latest }
    }
}

/// Highlights the item that held your light up when a shortcut couldn't lower it.
struct ItemFlash: View {
    let colour: Colour
    let isFlashing: Bool

    var body: some View {
        RoundedRectangle(cornerRadius: 7, style: .continuous)
            .fill(LightStyle.colour(colour).opacity(isFlashing ? 0.35 : 0))
            .animation(.easeOut(duration: 0.25), value: isFlashing)
    }
}
