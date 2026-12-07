import AndonKit
import SwiftUI

/// Your own status: Clear, Disrupted and Blocked, an Off switch, who you're with, your context, then what you're
/// waiting on. The buttons show the light you chose; your items can hold what everyone sees higher. Changes show at once.
struct OwnLightControl: View {
    let state: TeamState?
    let flashingItemID: Int?
    let actions: AndonActions

    private var yourLight: Light? { state.flatMap { $0.light(for: $0.you) } }
    private var colour: Colour { yourLight?.chosenColour ?? .green }
    private var items: [Item] { state?.yourItems ?? [] }
    private var context: String? { yourLight?.status }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            SectionTitle(text: "Your status")
            HStack(spacing: 6) {
                ForEach(Colour.levels, id: \.self) { option in
                    colourButton(option)
                }
                offButton
            }
            .padding(4)
            .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(Color.primary.opacity(DropdownColours.trackOpacity)))
            if colour == .off {
                Text("You're off: hidden from everyone's menu bar, and your own light is gone. Pick a light to start again.")
                    .font(.system(size: 12))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            joinRow
            contextRow
            itemsRow
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
    }

    /// Who you've joined, or who has joined you.
    @ViewBuilder
    private var joinRow: some View {
        if let state, let helpingID = state.youAreHelping, let person = state.members[helpingID] {
            HStack {
                Label("With \(person.name)", systemImage: "person.2.fill").font(.callout)
                Spacer()
                Button("Leave", action: actions.leave)
                    .buttonStyle(.bordered)
                    .controlSize(.small)
                    .help("Your light goes back to what it was before you joined")
            }
        }
        if let state, !state.helpers(of: state.you).isEmpty {
            WithYouRow(state: state)
        }
    }

    private var contextRow: some View {
        HStack(alignment: .center) {
            if let context {
                ContextText(text: context, font: .callout, colour: .primary)
            }
            if context == nil {
                Text("No context").font(.callout).foregroundStyle(.secondary)
            }
            Spacer()
            Button(context == nil ? "Set context…" : "Change…", action: actions.editContextFromDropdown)
                .buttonStyle(.bordered)
                .controlSize(.small)
        }
    }

    private var itemsRow: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                if let yourLight, yourLight.isHeldByItem {
                    Text("Everyone sees \(LightStyle.name(yourLight.colour)) while you're waiting on:")
                        .font(.system(size: 12))
                        .foregroundStyle(.secondary)
                }
                if items.isEmpty {
                    Text("Not waiting on anything").font(.callout).foregroundStyle(.secondary)
                }
                Spacer()
                Button(items.isEmpty ? "Add item…" : "Items…", action: actions.editItemsFromDropdown)
                    .buttonStyle(.bordered)
                    .controlSize(.small)
                    .help("Something you're waiting on (⌃⌥I)")
            }
            ItemLines(items: items, limit: items.count, flashingItemID: flashingItemID, onDismiss: actions.dismissItem)
        }
    }

    private func colourButton(_ option: Colour) -> some View {
        segment(option, isSelected: option == colour) {
            HStack(spacing: 6) {
                OwnLightMark(colour: option)
                Text(LightStyle.name(option)).font(.system(size: 13, weight: .semibold))
            }
            .frame(maxWidth: .infinity, minHeight: 36)
        }
    }

    /// Narrower than the three lights: it's a switch, not a signal.
    private var offButton: some View {
        segment(.off, isSelected: colour == .off) {
            OwnLightMark(colour: .off).frame(width: 44, height: 36)
        }
    }

    private func segment<Label: View>(_ option: Colour, isSelected: Bool, @ViewBuilder label: () -> Label) -> some View {
        Button { actions.pull(option) } label: {
            label()
                .background(
                    RoundedRectangle(cornerRadius: 9, style: .continuous)
                        .fill(isSelected ? LightStyle.colour(option).opacity(DropdownColours.selectedLightOpacity) : Color.clear)
                )
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(LightStyle.name(option)))
        .accessibilityAddTraits(isSelected ? .isSelected : [])
        .help(LightStyle.description(option))
    }
}
