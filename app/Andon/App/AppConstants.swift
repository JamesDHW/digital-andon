import Foundation

enum AppConstants {
    static let keychainService = "Andon"
    static let urlScheme = "andon"
    static let googleSignInPath = "auth/google/start"
    static let keychainAccount = "session"
    static let preferencesDefaultsKey = "andon.preferences"
    static let defaultServerInfoKey = "AndonDefaultServer"
    static let appcastInfoKey = "SUFeedURL"
    static let sparklePublicKeyInfoKey = "SUPublicEDKey"
    static let developmentServerVariable = "ANDON_API_URL"
    static let developmentTokenVariable = "ANDON_DEV_TOKEN"
    static let popoverWidth: CGFloat = 360
    /// How far in from the right of the screen the popover opens when the menu bar is hidden and the icon hasn't been seen yet.
    static let popoverFallbackInset: CGFloat = 200
    static let settingsMaxHeight: CGFloat = 460
    static let joinPickerMaxHeight: CGFloat = 380
    static let followingMaxHeight: CGFloat = 420
    /// Context is cut to this many lines until clicked.
    static let contextCollapsedLines = 2
    static let popoverReopenGuardSeconds: TimeInterval = 0.3
    static let deviceNameMaxLength = 80
    static let elapsedTimeRefreshSeconds: TimeInterval = 30
    static let socketPingSeconds: TimeInterval = 25
    static let socketSilenceLimitSeconds: TimeInterval = 70
    static let statusItemPadding: CGFloat = 8
    /// Changes to your light show on your screen at once and reach the team after this long without another change.
    static let lightSendDelaySeconds: TimeInterval = 3
    /// Key badges in hints share a width, so stacked hints line up.
    static let keyHintMinWidth: CGFloat = 28
    /// The context box grows with its text up to this many lines, then scrolls.
    static let contextEditorMaxLines: CGFloat = 3
    /// Lights your work items don't allow, on Your Status.
    static let blockedLightOpacity: Double = 0.35
    /// The double flash of the work items in the way of the light you asked for.
    static let itemBlinkCount = 2
    static let itemBlinkOnNanoseconds: UInt64 = 130_000_000
    static let itemBlinkOffNanoseconds: UInt64 = 90_000_000
    /// Other people's items shown under their name before "+N more".
    static let itemsShownPerPerson = 3
    static let itemsMaxHeight: CGFloat = 240
    /// How late macOS may fire the one-off timer that starts a red breathing at ten minutes.
    static let breathingTimerToleranceSeconds: TimeInterval = 1
    /// Lets macOS fire the ping together with other work instead of waking just for it.
    static let timerToleranceSeconds: TimeInterval = 5
    static let pulsePeriodSeconds: TimeInterval = 2
    /// A helper's face is this much of the person's, and this much of it shows past the face in front.
    static let helperScale: CGFloat = 0.78
    static let helperOverlap: CGFloat = 0.7
    static let socketPingText = "ping"
    static let socketPongText = "pong"
}
