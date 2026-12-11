import AppKit

/// The lights for people who hide the menu bar: a floating copy of the menu bar icon where the icon was last seen,
/// shown only while macOS has the real one parked off screen. The popover hangs from it too, since one opened from
/// the parked icon by a shortcut lands in a corner of the screen. It stays off full-screen apps unless the popover
/// is open.
@MainActor
final class MenuBarStandIn {
    private let button: NSStatusBarButton
    private let panel = NSPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
    private let clickView = ClickView()
    private let imageView = StatusImageView(frame: .zero)
    private var lastSeen: NSRect?
    private var width: CGFloat = 0
    private var isHoldingPopover = false
    private var occlusionObserver: NSObjectProtocol?

    init(button: NSStatusBarButton, onClick: @escaping () -> Void) {
        self.button = button
        clickView.onClick = onClick
        clickView.addSubview(imageView)
        panel.contentView = clickView
        panel.isReleasedWhenClosed = false
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.level = .statusBar
        panel.collectionBehavior = [.canJoinAllSpaces]
        // macOS says nothing when the menu bar hides or comes back, but the icon's window stops or starts being visible.
        occlusionObserver = NotificationCenter.default.addObserver(
            forName: NSWindow.didChangeOcclusionStateNotification, object: button.window, queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated { self?.refresh() }
        }
    }

    /// The same picture the menu bar icon has just been given.
    func show(_ image: CGImage, dimmed: CGImage?, scale: CGFloat, isBoosted: Bool, width: CGFloat) {
        self.width = width
        imageView.show(image, dimmed: dimmed, scale: scale, isBoosted: isBoosted)
        refresh()
    }

    func show(_ popover: NSPopover) {
        panel.collectionBehavior.insert(.fullScreenAuxiliary)
        refresh()
        isHoldingPopover = panel.isVisible
        let view: NSView = isHoldingPopover ? clickView : button
        popover.show(relativeTo: view.bounds, of: view, preferredEdge: .minY)
    }

    func popoverDidClose() {
        isHoldingPopover = false
        panel.collectionBehavior.remove(.fullScreenAuxiliary)
        refresh()
    }

    /// Hidden while the real icon is on screen, unless the popover hangs from it: hiding it would take the popover too.
    private func refresh() {
        if let frame = iconFrameOnScreen {
            lastSeen = frame
            guard isHoldingPopover else { return panel.orderOut(nil) }
        }
        let slot = rememberedFrame ?? Self.menuBarCorner()
        // The icon grows to the left, so its right edge is what stays put.
        panel.setFrame(NSRect(x: slot.maxX - width, y: slot.minY, width: width, height: slot.height), display: false)
        imageView.frame = clickView.bounds
        panel.orderFrontRegardless()
    }

    private var iconFrameOnScreen: NSRect? {
        guard let window = button.window, let screen = window.screen else { return nil }
        guard window.isVisible, window.occlusionState.contains(.visible), screen.frame.intersects(window.frame) else { return nil }
        return window.frame
    }

    /// Forgotten if the screen it was on has gone.
    private var rememberedFrame: NSRect? {
        guard let lastSeen, NSScreen.screens.contains(where: { $0.frame.intersects(lastSeen) }) else { return nil }
        return lastSeen
    }

    /// Until the icon has been seen once: towards the right of the main screen's menu bar.
    private static func menuBarCorner() -> NSRect {
        let screen = NSScreen.screens.first?.frame ?? .zero
        let height = NSStatusBar.system.thickness
        return NSRect(x: screen.maxX - AppConstants.standInFallbackInset, y: screen.maxY - height, width: 0, height: height)
    }
}

/// Takes the click the menu bar icon would have taken.
private final class ClickView: NSView {
    var onClick: () -> Void = {}

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool {
        true
    }

    override func mouseUp(with event: NSEvent) {
        onClick()
    }
}
