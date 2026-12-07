import { timeDay, timeHour, timeMinute } from "d3-time";

import { formatTick } from "./format.js";
import type { TimeRange } from "./timeRange.js";
import {
  ALL_HOURS_QUERY_VALUE,
  WORK_DAY_END_MINUTES,
  WORK_DAY_START_MINUTES,
  WORK_WEEKDAYS,
} from "./workHours.constants.js";

/** A time axis with nights and weekends cut out: each working day sits right after the one before. */
export type WorkHoursScale = {
  readonly x: (milliseconds: number) => number;
  readonly timeAt: (pixel: number) => number;
  readonly ticks: readonly { readonly x: number; readonly label: string }[];
  /** Where each night or weekend was cut out, drawn as a dashed line between days. */
  readonly cuts: readonly number[];
};

export const isWorkHoursOnly = (query: URLSearchParams): boolean => query.get("hours") !== ALL_HOURS_QUERY_VALUE;

/** What to add to the address for the box's state: nothing for the default. */
export const workHoursToQuery = (isOnly: boolean): Readonly<Record<string, string>> => (isOnly ? {} : { hours: ALL_HOURS_QUERY_VALUE });

/** The working stretches of each weekday inside the window, clipped to it. */
export const workIntervals = (range: TimeRange): readonly TimeRange[] =>
  timeDay
    .range(timeDay.floor(new Date(range.from)), new Date(range.to))
    .filter((day) => WORK_WEEKDAYS.includes(day.getDay()))
    .map((day) => ({
      from: Math.max(timeMinute.offset(day, WORK_DAY_START_MINUTES).getTime(), range.from),
      to: Math.min(timeMinute.offset(day, WORK_DAY_END_MINUTES).getTime(), range.to),
    }))
    .filter((interval) => interval.to > interval.from);

/** Null when the window holds no work hours at all (a weekend, say): the chart then shows real time. Anything outside
 * work hours sits at the edge of the nearest working stretch, so a line through a night has no length. */
export const workHoursScale = (range: TimeRange, plotLeft: number, plotRight: number, maxTicks: number): WorkHoursScale | null => {
  const intervals = workIntervals(range);
  const total = workedBetween(intervals);
  if (total === 0) return null;
  const starts = intervals.map((_, index) => workedBetween(intervals.slice(0, index)));
  const plotWidth = plotRight - plotLeft;
  const x = (milliseconds: number): number => plotLeft + (workedBefore(intervals, milliseconds) / total) * plotWidth;
  const timeAt = (pixel: number): number => {
    const target = (Math.min(Math.max(pixel - plotLeft, 0), plotWidth) / plotWidth) * total;
    const index = Math.max(0, starts.findLastIndex((start) => start <= target));
    return (intervals[index]?.from ?? range.from) + target - (starts[index] ?? 0);
  };
  return {
    x,
    timeAt,
    ticks: tickTimes(intervals, maxTicks).map((tick) => ({ x: x(tick.at), label: tick.label })),
    cuts: intervals.slice(1).map((interval) => x(interval.from)),
  };
};

const workedBetween = (intervals: readonly TimeRange[]): number => intervals.reduce((sum, interval) => sum + interval.to - interval.from, 0);

const workedBefore = (intervals: readonly TimeRange[], milliseconds: number): number =>
  intervals.reduce((sum, interval) => sum + Math.min(Math.max(milliseconds - interval.from, 0), interval.to - interval.from), 0);

/** Within one working day, whole hours; across several, the start of every day (or every few days, to fit). */
const tickTimes = (intervals: readonly TimeRange[], maxTicks: number): readonly { readonly at: number; readonly label: string }[] => {
  const [only] = intervals;
  const isOneDay = intervals.length === 1 && only !== undefined;
  if (isOneDay) {
    const hours = timeHour.range(timeHour.ceil(new Date(only.from)), new Date(only.to));
    const step = Math.max(1, Math.ceil(hours.length / Math.max(maxTicks, 1)));
    return hours.filter((_, index) => isEveryNth(index, step)).map((hour) => ({ at: hour.getTime(), label: formatTick(hour) }));
  }
  const step = Math.max(1, Math.ceil(intervals.length / Math.max(maxTicks, 1)));
  return intervals
    .filter((_, index) => isEveryNth(index, step))
    .map((interval) => ({ at: interval.from, label: formatTick(timeDay.floor(new Date(interval.from))) }));
};

const isEveryNth = (index: number, step: number): boolean => index % step === 0;
