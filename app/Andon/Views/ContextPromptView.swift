import AndonKit
import SwiftUI

struct ContextPromptView: View {
    let colour: Colour
    let current: String?
    let onSubmit: (String) -> Void
    let onCancel: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 10) {
                OwnLightMark(colour: colour, side: 18)
                    .shadow(color: LightStyle.colour(colour).opacity(0.7), radius: 5)
                    .help(LightStyle.name(colour))
                ContextEditor(text: current ?? "", onSubmit: onSubmit, onCancel: onCancel)
                    .frame(height: 100)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 8)
                    .background(RoundedRectangle(cornerRadius: 9, style: .continuous).fill(Color.primary.opacity(0.06)))
                    .overlay(RoundedRectangle(cornerRadius: 9, style: .continuous).strokeBorder(Color.primary.opacity(0.14)))
            }
            Text("Context history is retained in Digital Andon").font(.caption).foregroundStyle(.secondary)
            HStack(spacing: 10) {
                KeyHint(key: "⇧↩", action: "new line")
                Spacer()
                KeyHint(key: "esc", action: "cancel")
                KeyHint(key: "↩", action: "set")
            }
            .font(.system(size: 11))
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
        .onExitCommand(perform: onCancel)
    }
}

struct KeyHint: View {
    let key: String
    let action: String

    var body: some View {
        HStack(spacing: 5) {
            Text(key)
                .font(.system(size: 10, design: .monospaced))
                .padding(.horizontal, 5)
                .padding(.vertical, 1)
                .background(RoundedRectangle(cornerRadius: 4).fill(Color.primary.opacity(0.10)))
            Text(action).foregroundStyle(.secondary)
        }
    }
}

private struct ContextEditor: NSViewRepresentable {
    let text: String
    let onSubmit: (String) -> Void
    let onCancel: () -> Void

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeNSView(context: Context) -> NSScrollView {
        let scroll = NSTextView.scrollableTextView()
        guard let editor = scroll.documentView as? NSTextView else { return scroll }
        editor.isRichText = false
        editor.drawsBackground = false
        editor.font = .systemFont(ofSize: 16)
        editor.string = text
        editor.delegate = context.coordinator
        editor.setAccessibilityLabel("Context")
        scroll.drawsBackground = false
        DispatchQueue.main.async { editor.window?.makeFirstResponder(editor) }
        return scroll
    }

    func updateNSView(_ scroll: NSScrollView, context: Context) {
        context.coordinator.onSubmit = onSubmit
        context.coordinator.onCancel = onCancel
    }

    final class Coordinator: NSObject, NSTextViewDelegate {
        var onSubmit: ((String) -> Void)?
        var onCancel: (() -> Void)?

        func textView(_ textView: NSTextView, doCommandBy command: Selector) -> Bool {
            switch command {
            case #selector(NSResponder.insertNewline(_:)), #selector(NSResponder.insertLineBreak(_:)):
                if NSApp.currentEvent?.modifierFlags.contains(.shift) == true {
                    textView.insertText("\n", replacementRange: textView.selectedRange())
                } else {
                    onSubmit?(textView.string)
                }
                return true
            case #selector(NSResponder.cancelOperation(_:)):
                onCancel?()
                return true
            default:
                return false
            }
        }
    }
}
