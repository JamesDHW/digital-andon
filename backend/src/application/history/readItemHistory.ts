import type { AndonError } from "../../errors/andonError.js";
import type { StoredItem } from "../ports/itemStore.js";
import type { TeamDependencies } from "../teamDependencies.js";
import { HISTORY_EVENT_LIMIT } from "./history.constants.js";
import { validateHistoryQuery, type HistoryQuery } from "./readHistory.js";

export type ItemHistory = {
  readonly from: number;
  readonly to: number;
  /** Every item open at some point in the window, dismissed or not, newest first. */
  readonly items: readonly StoredItem[];
  /** True if the window held more items than are returned; narrow it to see them all. */
  readonly isTruncated: boolean;
};

/** What people were waiting on over a stretch of time. Shared like the lights themselves. */
export const readItemHistory = (dependencies: TeamDependencies, query: HistoryQuery): ItemHistory | AndonError => {
  const invalid = validateHistoryQuery(query);
  if (invalid !== undefined) return invalid;

  const items = dependencies.items.listDuring(query.memberIds, { from: query.from, to: query.to }, HISTORY_EVENT_LIMIT);
  if (items instanceof Error) return items;
  return { from: query.from, to: query.to, items, isTruncated: items.length >= HISTORY_EVENT_LIMIT };
};
