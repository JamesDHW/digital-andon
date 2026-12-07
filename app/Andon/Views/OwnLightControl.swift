import AndonKit
import SwiftUI

/// Your own status: Clear, Disrupted and Blocked, an Off switch, who you're with, your context, then your work items.
/// The buttons show what everyone sees. A work item holds your light at least at its colour, so lights below it are
/// greyed out; choosing one flashes the items in the way, and it goes through once they're dismissed (↑↓ and ↩ work
/// here while that's happening). Changes show at once.
struct OwnLightControl: View {
    let state: TeamState?
    @ObservedObject var focus: ItemFocus
    let actions: AndonActions

    @FocusState private var isItemsFocused: Bool

    private var yourLight: Light? { state.flatMap { $0.light(for: $0.you) } }
    private var colour: Colour { yourLight?.colour ?? .green }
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
            Divider()
            workItems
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

    private var workItems: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                SectionTitle(text: "Work items")
                Spacer()
                AddItemButton(action: actions.editItemsFromDropdown)
            }
            if items.isEmpty {
                Text("Not waiting on anything").font(.callout).foregroundStyle(.secondary)
            }
            ItemLines(
                items: items,
                limit: items.count,
                highlight: { focus.highlight(of: $0, showsSelection: false) },
                onDismiss: actions.dismissItem
            )
            .focusable(focus.isResolving)
            .focusEffectDisabled()
            .focused($isItemsFocused)
            .onKeyPress(.upArrow) { moveFocus(by: -1) }
            .onKeyPress(.downArrow) { moveFocus(by: 1) }
            .onKeyPress(.return) { dismissFocused() }
            .onChange(of: focus.isResolving) { _, isResolving in isItemsFocused = isResolving }
            .onAppear { if focus.isResolving { DispatchQueue.main.async { isItemsFocused = true } } }
        }
    }

    private func moveFocus(by offset: Int) -> KeyPress.Result {
        guard focus.isResolving else { return .ignored }
        _ = focus.move(by: offset, in: items)
        return .handled
    }

    private func dismissFocused() -> KeyPress.Result {
        guard focus.isResolving else { return .ignored }
        actions.dismissSelectedItem()
        return .handled
    }

    /// Greyed out below your most blocking work item; clicking it anyway flashes the items in the way.
    private func colourButton(_ option: Colour) -> some View {
        let isAllowed = Item.blocking(items, from: option).isEmpty
        let help = isAllowed ? LightStyle.description(option) : "Dismiss the work items above \(LightStyle.name(option)) first"
        return segment(option, isSelected: option == colour, help: help) {
            HStack(spacing: 6) {
                OwnLightMark(colour: option)
                Text(LightStyle.name(option)).font(.system(size: 13, weight: .semibold))
            }
            .frame(maxWidth: .infinity, minHeight: 36)
            .opacity(isAllowed ? 1 : AppConstants.blockedLightOpacity)
        }
    }

    /// Narrower than the three lights: it's a switch, not a signal.
    private var offButton: some View {
        segment(.off, isSelected: colour == .off, help: LightStyle.description(.off)) {
            OwnLightMark(colour: .off).frame(width: 44, height: 36)
        }
    }

    private func segment<Label: View>(_ option: Colour, isSelected: Bool, help: String, @ViewBuilder label: () -> Label) -> some View {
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
        .help(help)
    }
}
