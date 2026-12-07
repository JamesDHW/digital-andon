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

/// One of your work items: click the colour to flip it, edit the text and press ↩, or dismiss it.
struct ItemEditorRow: View {
    let item: Item
    let highlight: ItemHighlight
    let actions: AndonActions

    @State private var text: String

    init(item: Item, highlight: ItemHighlight, actions: AndonActions) {
        self.item = item
        self.highlight = highlight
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
            ForEach(ContextLinks.links(in: item.text), id: \.self) { url in
                Link(destination: url) { Image(systemName: "arrow.up.right.square") }
                    .help(url.absoluteString)
            }
            if item.isFromAutomation {
                Image(systemName: "gearshape.2").foregroundStyle(.secondary).help("Added by \(item.source)")
            }
            DismissItemButton(isFocused: highlight == .selected) { actions.dismissItem(item) }
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 4)
        .background(ItemHighlightBackground(colour: item.colour, highlight: highlight))
        .onChange(of: item.text) { _, latest in text = latest }
    }
}
