import AppKit

/// What the popover hangs from: usually the menu bar icon. With the menu bar hidden (set to hide automatically, or
/// behind a full-screen app) macOS parks the icon off screen, and a popover opened from it by a shortcut lands in a
/// corner of the screen. Then it hangs from an invisible window where the icon was last seen instead.
@MainActor
final class PopoverAnchor {
    private var lastSeen: NSRect?
    private var standIn: NSWindow?

    func show(_ popover: NSPopover, from button: NSStatusBarButton) {
        let view = view(for: button)
        popover.show(relativeTo: view.bounds, of: view, preferredEdge: .minY)
    }

    func popoverDidClose() {
        standIn?.orderOut(nil)
    }

    private func view(for button: NSStatusBarButton) -> NSView {
        if let frame = Self.frameOnScreen(of: button) {
            lastSeen = frame
            return button
        }
        let window = standIn ?? Self.makeStandIn()
        standIn = window
        guard let contentView = window.contentView else { return button }
        window.setFrame(rememberedFrame ?? Self.menuBarCorner(), display: false)
        window.orderFrontRegardless()
        return contentView
    }

    /// Forgotten if the screen it was on has gone.
    private var rememberedFrame: NSRect? {
        guard let lastSeen, NSScreen.screens.contains(where: { $0.frame.intersects(lastSeen) }) else { return nil }
        return lastSeen
    }

    private static func frameOnScreen(of button: NSStatusBarButton) -> NSRect? {
        guard let window = button.window, let screen = window.screen else { return nil }
        guard window.isVisible, window.occlusionState.contains(.visible), screen.frame.intersects(window.frame) else { return nil }
        return window.frame
    }

    /// Until the icon has been seen once: the right of the main screen's menu bar.
    private static func menuBarCorner() -> NSRect {
        let screen = NSScreen.screens.first?.frame ?? .zero
        let height = NSStatusBar.system.thickness
        return NSRect(x: screen.maxX - AppConstants.popoverFallbackInset, y: screen.maxY - height, width: 1, height: height)
    }

    private static func makeStandIn() -> NSWindow {
        let window = NSWindow(contentRect: .zero, styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.ignoresMouseEvents = true
        window.level = .statusBar
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        return window
    }
}
