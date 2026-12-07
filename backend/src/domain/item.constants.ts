/** Automation keys, e.g. pr-andon-42. */
export const ITEM_KEY_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;
/** Not a WIP limit: only a guard against a looping script filling someone's list. */
export const ITEMS_MAX_OPEN = 100;
/** Higher is more urgent; off is below everything, since items never switch anyone on. */
export const COLOUR_SEVERITY = { off: -1, green: 0, amber: 1, red: 2 } as const;
