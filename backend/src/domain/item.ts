import type { Colour } from "./colour.js";
import { COLOUR_SEVERITY } from "./item.constants.js";
import type { MemberId } from "./memberId.js";

/** How much something you're waiting on affects you: amber slows you down, red stops you. */
export type ItemColour = Extract<Colour, "amber" | "red">;

/** Something you're waiting on. Added by hand in the app, or by one of your own automations under a key. */
export type Item = {
  readonly id: number;
  readonly memberId: MemberId;
  readonly colour: ItemColour;
  readonly text: string;
  /** Set by automations so repeating a request updates the same item; null for items added by hand. */
  readonly key: string | null;
  /** "app", or the name of the token that added it. */
  readonly source: string;
  readonly createdAt: number;
};

/** Most blocking first, then the one that has waited longest. */
export const sortItems = (items: readonly Item[]): readonly Item[] => items.toSorted(compareItems);

const compareItems = (first: Item, second: Item): number => {
  const bySeverity = COLOUR_SEVERITY[second.colour] - COLOUR_SEVERITY[first.colour];
  if (bySeverity !== 0) return bySeverity;
  const byAge = first.createdAt - second.createdAt;
  if (byAge !== 0) return byAge;
  return first.id - second.id;
};

export const highestItemColour = (items: readonly Item[]): ItemColour | null => sortItems(items).at(0)?.colour ?? null;

/** Your light is the higher of the one you set and your items. Off stays off: items never switch you on. */
export const effectiveColour = (ownColour: Colour, raisedTo: ItemColour | null): Colour => {
  const isUnraised = raisedTo === null || ownColour === "off";
  if (isUnraised) return ownColour;
  return COLOUR_SEVERITY[raisedTo] > COLOUR_SEVERITY[ownColour] ? raisedTo : ownColour;
};
