import { InvalidRequestError, NotFoundError, type AndonError } from "../../errors/andonError.js";
import { ITEMS_MAX_OPEN } from "../../domain/item.constants.js";
import { highestItemColour, sortItems, type Item, type ItemColour } from "../../domain/item.js";
import type { MemberId } from "../../domain/memberId.js";
import { raiseLight } from "../../domain/pullCord.js";
import { normaliseStatus } from "../../domain/status.js";
import { toEveryone, type Delivery } from "../../protocol/serverMessage.js";
import { changeEvent, isSameLight, publishLight } from "../changeLight.js";
import { currentLight } from "../currentLight.js";
import type { TeamDependencies } from "../teamDependencies.js";

export type ItemChange = {
  readonly colour: ItemColour;
  readonly rawText: string;
};

/** Something you're waiting on, added by hand. Your light rises to it if it's higher. */
export const addItem = (dependencies: TeamDependencies, memberId: MemberId, change: ItemChange): readonly Delivery[] | AndonError => {
  const added = createItem(dependencies, memberId, change, { key: null, source: "app" });
  if (added instanceof Error) return added;
  return settleItems(dependencies, memberId);
};

/** Any of your items can be edited or dismissed, whoever added it. */
export const updateItem = (
  dependencies: TeamDependencies,
  memberId: MemberId,
  itemId: number,
  change: { readonly colour: ItemColour | undefined; readonly rawText: string | undefined },
): readonly Delivery[] | AndonError => {
  const existing = findOwnItem(dependencies, memberId, itemId);
  if (existing instanceof Error) return existing;
  const text = change.rawText === undefined ? existing.text : itemText(change.rawText);
  if (text instanceof Error) return text;

  const colour = change.colour ?? existing.colour;
  const isUnchanged = colour === existing.colour && text === existing.text;
  if (isUnchanged) return [];
  const updated = dependencies.items.update(memberId, itemId, { colour, text });
  if (updated instanceof Error) return updated;
  return settleItems(dependencies, memberId);
};

/** A dismissed item an automation added stays dismissed until the automation clears it, so a sync that runs again
 * doesn't bring it straight back. */
export const dismissItem = (dependencies: TeamDependencies, memberId: MemberId, itemId: number): readonly Delivery[] | AndonError => {
  const existing = findOwnItem(dependencies, memberId, itemId);
  if (existing instanceof Error) return existing;
  const dismissed = dependencies.items.dismiss(memberId, itemId, dependencies.now());
  if (dismissed instanceof Error) return dismissed;
  return settleItems(dependencies, memberId);
};

/** "Dismiss all and go green": the app sends this, then your green. */
export const dismissItems = (dependencies: TeamDependencies, memberId: MemberId): readonly Delivery[] | AndonError => {
  const items = dependencies.items.listOpenOf(memberId);
  if (items instanceof Error) return items;
  if (items.length === 0) return [];
  const dismissed = dependencies.items.dismissAllOf(memberId, dependencies.now());
  if (dismissed instanceof Error) return dismissed;
  return settleItems(dependencies, memberId);
};

export type KeyedItemOutcome = {
  /** Null when you dismissed this key's item and the automation hasn't cleared it since. */
  readonly waitingOn: Item | null;
  readonly deliveries: readonly Delivery[];
};

/** An automation adding or updating its item. Repeating the same request changes nothing and tells nobody. */
export const putKeyedItem = (
  dependencies: TeamDependencies,
  memberId: MemberId,
  key: string,
  change: ItemChange,
  source: string,
): KeyedItemOutcome | AndonError => {
  const existing = dependencies.items.findByKey(memberId, key);
  if (existing instanceof Error) return existing;
  if (existing === null) return addKeyedItem(dependencies, memberId, key, change, source);
  if (existing.dismissedAt !== null) return { waitingOn: null, deliveries: [] };

  const text = itemText(change.rawText);
  if (text instanceof Error) return text;
  const changed: Item = { id: existing.id, memberId, colour: change.colour, text, key, source: existing.source, createdAt: existing.createdAt };
  const isUnchanged = changed.colour === existing.colour && changed.text === existing.text;
  if (isUnchanged) return { waitingOn: changed, deliveries: [] };

  const updated = dependencies.items.update(memberId, existing.id, { colour: changed.colour, text: changed.text });
  if (updated instanceof Error) return updated;
  const deliveries = settleItems(dependencies, memberId);
  if (deliveries instanceof Error) return deliveries;
  return { waitingOn: changed, deliveries };
};

/** The automation is done with its key: its item goes, and the key can be used again. */
export const clearKeyedItem = (dependencies: TeamDependencies, memberId: MemberId, key: string): readonly Delivery[] | AndonError => {
  const existing = dependencies.items.findByKey(memberId, key);
  if (existing instanceof Error) return existing;
  if (existing === null) return [];

  const isOpen = existing.dismissedAt === null;
  const dismissed = isOpen ? dependencies.items.dismiss(memberId, existing.id, dependencies.now()) : undefined;
  if (dismissed instanceof Error) return dismissed;
  const released = dependencies.items.releaseKey(memberId, key);
  if (released instanceof Error) return released;
  if (!isOpen) return [];
  return settleItems(dependencies, memberId);
};

const addKeyedItem = (dependencies: TeamDependencies, memberId: MemberId, key: string, change: ItemChange, source: string): KeyedItemOutcome | AndonError => {
  const added = createItem(dependencies, memberId, change, { key, source });
  if (added instanceof Error) return added;
  const deliveries = settleItems(dependencies, memberId);
  if (deliveries instanceof Error) return deliveries;
  return { waitingOn: added, deliveries };
};

const createItem = (
  dependencies: TeamDependencies,
  memberId: MemberId,
  change: ItemChange,
  origin: { readonly key: string | null; readonly source: string },
): Item | AndonError => {
  const text = itemText(change.rawText);
  if (text instanceof Error) return text;
  const open = dependencies.items.listOpenOf(memberId);
  if (open instanceof Error) return open;
  if (open.length >= ITEMS_MAX_OPEN) return new InvalidRequestError(`You already have ${ITEMS_MAX_OPEN} open items. Dismiss some first.`);

  return dependencies.items.add({ memberId, colour: change.colour, text, key: origin.key, source: origin.source, createdAt: dependencies.now() });
};

/** After any change to someone's items: their light follows the highest one, and everyone gets their new list. */
const settleItems = (dependencies: TeamDependencies, memberId: MemberId): readonly Delivery[] | AndonError => {
  const items = dependencies.items.listOpenOf(memberId);
  if (items instanceof Error) return items;
  const light = currentLight(dependencies, memberId);
  if (light instanceof Error) return light;

  const at = dependencies.now();
  const raised = raiseLight(light, highestItemColour(items), at);
  const lightDeliveries = isSameLight(light, raised) ? [] : publishLight(dependencies, raised, changeEvent(light, raised, "item", at));
  if (lightDeliveries instanceof Error) return lightDeliveries;
  return [...lightDeliveries, toEveryone({ type: "items", memberId, items: sortItems(items) })];
};

const findOwnItem = (dependencies: TeamDependencies, memberId: MemberId, itemId: number): Item | AndonError => {
  const found = dependencies.items.findOpen(memberId, itemId);
  if (found instanceof Error) return found;
  if (found === null) return new NotFoundError("That item isn't open any more.");
  return found;
};

const itemText = (rawText: string): string | AndonError => {
  const text = normaliseStatus(rawText);
  if (text === null) return new InvalidRequestError("Say what you're waiting on.");
  return text;
};
