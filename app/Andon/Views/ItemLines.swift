import AndonKit
import SwiftUI

/// What someone is waiting on, compact under their context: a dot in the item's colour and one line of text each,
/// most blocking first, with any links clickable where they are. Hover for the whole text.
struct ItemLines: View {
    let items: [Item]
    var limit: Int = AppConstants.itemsShownPerPerson
    /// Your own items: flashed or focused while you dismiss your way to a lower light.
    var highlight: (Item) -> ItemHighlight = { _ in .none }
    /// Shown on your own items only.
    var onDismiss: ((Item) -> Void)?

    var body: some View {
        if !items.isEmpty {
            VStack(alignment: .leading, spacing: 2) {
                ForEach(items.prefix(limit)) { item in
                    line(item, highlight: highlight(item))
                }
                if items.count > limit {
                    Text("+\(items.count - limit) more").font(.system(size: 11)).foregroundStyle(.secondary)
                }
            }
        }
    }

    private func line(_ item: Item, highlight: ItemHighlight) -> some View {
        HStack(spacing: 6) {
            Circle().fill(LightStyle.colour(item.colour)).frame(width: 7, height: 7)
                .accessibilityLabel(Text(LightStyle.name(item.colour)))
            Text(ContextLinks.attributed(item.text))
                .font(.system(size: 12))
                .lineLimit(1)
                .truncationMode(.tail)
                .help(item.text)
            Spacer(minLength: 0)
            if let onDismiss {
                DismissItemButton(isFocused: highlight == .selected) { onDismiss(item) }
            }
        }
        .padding(.horizontal, 4)
        .padding(.vertical, 1)
        .background(ItemHighlightBackground(colour: item.colour, highlight: highlight))
    }
}

/// The ✕ on one of your items. White while it has keyboard focus, so ↩ visibly means "dismiss this".
struct DismissItemButton: View {
    let isFocused: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: isFocused ? "xmark.circle.fill" : "xmark")
                .font(.system(size: isFocused ? 13 : 9, weight: .semibold))
                .foregroundStyle(isFocused ? Color.white : Color.secondary)
                .frame(width: 16, height: 16)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help(isFocused ? "Dismiss (↩)" : "Dismiss")
    }
}

/// An item's background: a strong blink of its colour while it's in the way, a softer one while it has keyboard focus.
struct ItemHighlightBackground: View {
    let colour: Colour
    let highlight: ItemHighlight

    var body: some View {
        RoundedRectangle(cornerRadius: 7, style: .continuous)
            .fill(LightStyle.colour(colour).opacity(opacity))
            .animation(.easeOut(duration: 0.08), value: highlight)
    }

    private var opacity: Double {
        switch highlight {
        case .none: return 0
        case .blink: return 0.7
        case .selected: return 0.32
        }
    }
}
