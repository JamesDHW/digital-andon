import AndonKit
import SwiftUI

/// What someone is waiting on, compact under their context: a dot in the item's colour and one line of text each,
/// most blocking first. Hover for the whole text.
struct ItemLines: View {
    let items: [Item]
    var limit: Int = AppConstants.itemsShownPerPerson
    var flashingItemID: Int?
    /// Shown on your own items only.
    var onDismiss: ((Item) -> Void)?

    var body: some View {
        if !items.isEmpty {
            VStack(alignment: .leading, spacing: 2) {
                ForEach(items.prefix(limit)) { item in
                    line(item)
                }
                if items.count > limit {
                    Text("+\(items.count - limit) more").font(.system(size: 11)).foregroundStyle(.secondary)
                }
            }
        }
    }

    private func line(_ item: Item) -> some View {
        HStack(spacing: 6) {
            Circle().fill(LightStyle.colour(item.colour)).frame(width: 7, height: 7)
                .accessibilityLabel(Text(LightStyle.name(item.colour)))
            Text(item.text).font(.system(size: 12)).lineLimit(1).truncationMode(.tail).help(item.text)
            Spacer(minLength: 0)
            if let onDismiss {
                Button { onDismiss(item) } label: {
                    Image(systemName: "xmark").font(.system(size: 9, weight: .semibold)).foregroundStyle(.secondary)
                }
                .buttonStyle(.plain)
                .help("Dismiss")
            }
        }
        .padding(.horizontal, 4)
        .background(ItemFlash(colour: item.colour, isFlashing: item.id == flashingItemID))
    }
}
