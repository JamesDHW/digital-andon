/** Personal tokens start with this, so they're easy to spot in a leaked file or a secret scanner. */
export const API_TOKEN_PREFIX = "andon_";
/** Checked in the Worker, so a malformed token never reaches the team's Durable Object. */
export const API_TOKEN_PATTERN = /^andon_[A-Za-z0-9_-]{20,200}$/;
export const API_TOKEN_NAME_MAX_LENGTH = 80;
export const API_TOKENS_MAX_PER_MEMBER = 20;
/** Changes someone's tokens can make to their light, items or context in one hour, across all their tokens.
 * Requests that change nothing don't count. */
export const API_WRITES_PER_WINDOW = 60;
export const API_USAGE_WINDOW_MS = 60 * 60 * 1000;
