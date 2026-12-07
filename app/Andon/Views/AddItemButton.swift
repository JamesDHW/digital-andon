import SwiftUI

/// The small round + beside "Work items": Liquid Glass on macOS 26, a bordered circle before it.
struct AddItemButton: View {
    let action: () -> Void

    var body: some View {
        let button = Button(action: action) {
            Image(systemName: "plus")
                .font(.system(size: 11, weight: .semibold))
                .frame(width: 18, height: 18)
        }
        .buttonBorderShape(.circle)
        .controlSize(.small)
        .help("Add something you're waiting on (⌃⌥I)")
        if #available(macOS 26.0, *) {
            button.buttonStyle(.glass)
        } else {
            button.buttonStyle(.bordered)
        }
    }
}
