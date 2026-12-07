import type { Item } from "@backend/domain/item.js";
import type { Member } from "@backend/domain/member.js";
import { median } from "./stats.js";
import type { TimeRange } from "./timeRange.js";

/** An item as the history endpoint returns it: open until dismissed. */
export type HistoricItem = Item & { readonly dismissedAt: number | null };

/** One item drawn as a bar, clipped to the window, in the row of its person's stack it was packed into. */
export type ItemBar = {
  readonly waitingOn: HistoricItem;
  readonly from: number;
  readonly to: number;
  readonly row: number;
  readonly isOpen: boolean;
};

/** One person's items: as many rows as they had items open at once, so the stack's height is what they waited on. */
export type ItemLane = {
  readonly member: Member;
  readonly bars: readonly ItemBar[];
  readonly rows: number;
};

export type ItemSummary = {
  readonly opened: number;
  readonly mostAtOnce: number;
  readonly medianWaitMs: number | null;
  readonly longestOpenMs: number | null;
};

export const itemLanes = (members: readonly Member[], items: readonly HistoricItem[], range: TimeRange, now: number): readonly ItemLane[] =>
  members.map((member) => {
    const clipped = items.filter((waiting) => waiting.memberId === member.id).map((waiting) => clip(waiting, range, now));
    const bars = packBars(clipped.toSorted((first, second) => first.from - second.from), []);
    return { member, bars, rows: Math.max(1, ...bars.map((bar) => bar.row + 1)) };
  });

/** How many were opened in the window, the most open at once across everyone, and how long they waited. */
export const summariseItems = (items: readonly HistoricItem[], range: TimeRange, now: number): ItemSummary => {
  const waits = items.flatMap((waiting) => (waiting.dismissedAt === null ? [] : [waiting.dismissedAt - waiting.createdAt]));
  const openAges = items.flatMap((waiting) => (waiting.dismissedAt === null ? [now - waiting.createdAt] : []));
  return {
    opened: items.filter((waiting) => waiting.createdAt >= range.from).length,
    mostAtOnce: mostOpenAtOnce(items.map((waiting) => clip(waiting, range, now))),
    medianWaitMs: median(waits.toSorted(ascending)),
    longestOpenMs: openAges.length === 0 ? null : Math.max(...openAges),
  };
};

const clip = (waiting: HistoricItem, range: TimeRange, now: number): ItemBar => ({
  waitingOn: waiting,
  from: Math.max(waiting.createdAt, range.from),
  to: Math.min(waiting.dismissedAt ?? now, range.to),
  row: 0,
  isOpen: waiting.dismissedAt === null,
});

/** Each bar goes in the first row that's free by the time it opened: greedy packing, which uses exactly as many rows
 * as the most items open at one moment. Bars must be sorted by start.
 * ponytail: one call per bar, fine for one person's items in a window; make it iterative if anyone has thousands. */
const packBars = (unpacked: readonly ItemBar[], packed: readonly ItemBar[]): readonly ItemBar[] => {
  const [next, ...rest] = unpacked;
  if (next === undefined) return packed;
  return packBars(rest, [...packed, { ...next, row: firstFreeRow(packed, next.from) }]);
};

const firstFreeRow = (packed: readonly ItemBar[], from: number): number => {
  const busyRows = packed.filter((bar) => bar.to > from).map((bar) => bar.row);
  return Array.from({ length: busyRows.length + 1 }, (_, row) => row).find((row) => !busyRows.includes(row)) ?? busyRows.length;
};

/** The most open at once is reached as some item opens: count, at each opening, how many had opened and not yet
 * closed. A close at the same moment as an open counts first. */
const mostOpenAtOnce = (bars: readonly ItemBar[]): number => {
  const starts = bars.map((bar) => bar.from).toSorted(ascending);
  const ends = bars.map((bar) => bar.to).toSorted(ascending);
  return Math.max(0, ...starts.map((at) => countAtOrBefore(starts, at, 0, starts.length) - countAtOrBefore(ends, at, 0, ends.length)));
};

/** How many of these sorted moments are at or before `at`, by binary search. */
const countAtOrBefore = (sorted: readonly number[], at: number, low: number, high: number): number => {
  if (low >= high) return low;
  const middle = Math.floor((low + high) / 2);
  const isAtOrBefore = (sorted[middle] ?? Number.POSITIVE_INFINITY) <= at;
  return isAtOrBefore ? countAtOrBefore(sorted, at, middle + 1, high) : countAtOrBefore(sorted, at, low, middle);
};

const ascending = (first: number, second: number): number => first - second;
