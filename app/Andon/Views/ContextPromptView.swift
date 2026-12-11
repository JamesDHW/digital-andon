import AndonKit
import SwiftUI

struct ContextPromptView: View {
    let colour: Colour
    let current: String?
    let onSubmit: (String) -> Void
    let onCancel: () -> Void

    /// One line to start; grows as the text wraps, up to three lines, then scrolls.
    @State private var editorHeight: CGFloat = ContextEditor.singleLineHeight

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 10) {
                OwnLightMark(colour: colour, side: 18)
                    .shadow(color: LightStyle.colour(colour).opacity(0.7), radius: 5)
                    .help(LightStyle.name(colour))
                ContextEditor(text: current ?? "", height: $editorHeight, onSubmit: onSubmit, onCancel: onCancel)
                    .frame(height: editorHeight)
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
                .lineLimit(1)
                .fixedSize()
                .padding(.horizontal, 5)
                .padding(.vertical, 1)
                .frame(minWidth: AppConstants.keyHintMinWidth)
                .background(RoundedRectangle(cornerRadius: 4).fill(Color.primary.opacity(0.10)))
            Text(action).foregroundStyle(.secondary).lineLimit(1)
        }
        .fixedSize()
    }
}

private struct ContextEditor: NSViewRepresentable {
    let text: String
    @Binding var height: CGFloat
    let onSubmit: (String) -> Void
    let onCancel: () -> Void

    private static let font = NSFont.systemFont(ofSize: 16)
    static var singleLineHeight: CGFloat { NSLayoutManager().defaultLineHeight(for: font) }

    func makeCoordinator() -> Coordinator { Coordinator(height: $height) }

    func makeNSView(context: Context) -> NSScrollView {
        let scroll = NSTextView.scrollableTextView()
        guard let editor = scroll.documentView as? NSTextView else { return scroll }
        editor.isRichText = false
        editor.drawsBackground = false
        editor.font = Self.font
        editor.string = text
        editor.delegate = context.coordinator
        editor.setAccessibilityLabel("Context")
        scroll.drawsBackground = false
        scroll.autohidesScrollers = true
        DispatchQueue.main.async {
            editor.window?.makeFirstResponder(editor)
            context.coordinator.fitHeight(to: editor)
        }
        return scroll
    }

    func updateNSView(_ scroll: NSScrollView, context: Context) {
        context.coordinator.onSubmit = onSubmit
        context.coordinator.onCancel = onCancel
        context.coordinator.height = $height
    }

    final class Coordinator: NSObject, NSTextViewDelegate {
        var onSubmit: ((String) -> Void)?
        var onCancel: (() -> Void)?
        var height: Binding<CGFloat>

        init(height: Binding<CGFloat>) {
            self.height = height
        }

        func textDidChange(_ notification: Notification) {
            guard let editor = notification.object as? NSTextView else { return }
            fitHeight(to: editor)
        }

        /// As many lines as the text wraps to, between one and the most the box shows before scrolling.
        func fitHeight(to editor: NSTextView) {
            guard let layoutManager = editor.layoutManager, let container = editor.textContainer, let font = editor.font else { return }
            layoutManager.ensureLayout(for: container)
            let lineHeight = layoutManager.defaultLineHeight(for: font)
            let lines = min(max((layoutManager.usedRect(for: container).height / lineHeight).rounded(), 1), AppConstants.contextEditorMaxLines)
            let fitted = lines * lineHeight + editor.textContainerInset.height * 2
            guard abs(fitted - height.wrappedValue) > 0.5 else { return }
            DispatchQueue.main.async { self.height.wrappedValue = fitted }
        }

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
