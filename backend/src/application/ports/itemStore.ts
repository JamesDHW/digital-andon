import type { AndonError } from "../../errors/andonError.js";
import type { Item, ItemColour } from "../../domain/item.js";
import type { MemberId } from "../../domain/memberId.js";

export type NewItem = Omit<Item, "id">;

/** An item as stored: open until dismissed. */
export type StoredItem = Item & { readonly dismissedAt: number | null };

export type ItemStore = {
  /** Every open item on the team. */
  readonly listOpen: () => readonly Item[] | AndonError;
  readonly listOpenOf: (memberId: MemberId) => readonly Item[] | AndonError;
  readonly findOpen: (memberId: MemberId, itemId: number) => Item | null | AndonError;
  /** The item an automation's key names, open or dismissed but not yet cleared by the automation. */
  readonly findByKey: (memberId: MemberId, key: string) => StoredItem | null | AndonError;
  readonly add: (newItem: NewItem) => Item | AndonError;
  readonly update: (memberId: MemberId, itemId: number, change: { readonly colour: ItemColour; readonly text: string }) => undefined | AndonError;
  readonly dismiss: (memberId: MemberId, itemId: number, at: number) => undefined | AndonError;
  readonly dismissAllOf: (memberId: MemberId, at: number) => undefined | AndonError;
  /** The automation cleared its key: a dismissed item stops holding it, so the key can be used again. */
  readonly releaseKey: (memberId: MemberId, key: string) => undefined | AndonError;
  /** Items open at any point in a stretch of time, for charting. `to` is exclusive. */
  readonly listDuring: (memberIds: readonly MemberId[], during: { readonly from: number; readonly to: number }, limit: number) => readonly StoredItem[] | AndonError;
};
