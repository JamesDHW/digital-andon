import type { ReactElement } from "react";

import { isMemberId, type MemberId } from "@backend/domain/memberId.js";
import type { TeamSnapshot } from "../domain/board.js";
import { formatDuration } from "../domain/format.js";
import { itemLanes, summariseItems, type ItemSummary } from "../domain/itemHistory.js";
import { resolveWindow, windowFromQuery, windowToQuery, type TimeWindow } from "../domain/timeRange.js";
import { LIVE_WINDOW_REFRESH_MS } from "../domain/web.constants.js";
import { isWorkHoursOnly, workHoursToQuery } from "../domain/workHours.js";
import { useElementWidth } from "../hooks/useElementWidth.js";
import { useItemHistory } from "../hooks/useItemHistory.js";
import { useNow } from "../hooks/useNow.js";
import type { Route } from "../hooks/useRoute.js";
import { ItemsChart } from "../ui/ItemsChart.js";
import { PeoplePicker } from "../ui/PeoplePicker.js";
import { TimeRangePicker } from "../ui/TimeRangePicker.js";
import { WorkHoursToggle } from "../ui/WorkHoursToggle.js";

type ItemsPageProps = {
  readonly token: string;
  readonly route: Route;
  readonly snapshot: TeamSnapshot;
  readonly liveSince: number | null;
  readonly onSignedOut: () => void;
};

/** What people were waiting on, and for how long: work in progress made visible instead of limited. */
export const ItemsPage = ({ token, route, snapshot, liveSince, onSignedOut }: ItemsPageProps): ReactElement => {
  const now = useNow(LIVE_WINDOW_REFRESH_MS);
  const window = windowFromQuery(route.query);
  const range = resolveWindow(window, now);
  const people = selectedPeople(route.query, snapshot);
  const { history, isLoading, problem } = useItemHistory(token, window, people, snapshot.items, liveSince, onSignedOut);
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const items = history?.items ?? [];
  const members = snapshot.members.filter((member) => people.includes(member.id));
  const isWorkHours = isWorkHoursOnly(route.query);
  const update = (changedPeople: readonly MemberId[], changedWindow: TimeWindow, changedWorkHours: boolean): void =>
    route.replaceQuery({ people: changedPeople.join(","), ...windowToQuery(changedWindow), ...workHoursToQuery(changedWorkHours) });
  const handlePeople = (changed: readonly MemberId[]): void => update(changed, window, isWorkHours);
  const handleWindow = (changed: TimeWindow): void => update(people, changed, isWorkHours);
  const handleWorkHours = (changed: boolean): void => update(people, window, changed);
  const canDraw = width > 0 && members.length > 0;
  return (
    <div className="p-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Waiting on</h1>
        <div className="flex flex-wrap gap-2">
          <PeoplePicker members={snapshot.members} selected={people} follows={snapshot.follows} onChange={handlePeople} />
          <TimeRangePicker window={window} range={range} onChange={handleWindow} />
          <WorkHoursToggle isChecked={isWorkHours} onChange={handleWorkHours} />
        </div>
      </header>
      <div className="mb-6">
        <SummaryTiles summary={summariseItems(items, range, now)} />
      </div>
      <div ref={ref} className="rounded-lg border border-border bg-surface-raised p-4">
        {problem !== null && <p className="text-sm text-ink-secondary">{problem}</p>}
        {canDraw && <ItemsChart lanes={itemLanes(members, items, range, now)} range={range} isWorkHoursOnly={isWorkHours} now={now} width={Math.max(width - 32, 0)} />}
        {history?.items.length === 0 && <p className="mt-3 text-sm text-ink-muted">Nobody here was waiting on anything in this window.</p>}
        {history?.isTruncated === true && <p className="mt-3 text-sm text-ink-muted">There were more items than can be shown. Choose a shorter window or fewer people.</p>}
        {isLoading && <p className="mt-2 text-xs text-ink-muted">Loading…</p>}
      </div>
    </div>
  );
};

type SummaryTilesProps = {
  readonly summary: ItemSummary;
};

const SummaryTiles = ({ summary }: SummaryTilesProps): ReactElement => (
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    <Tile label="Items added" value={String(summary.opened)} />
    <Tile label="Most open at once" value={String(summary.mostAtOnce)} />
    <Tile label="Median wait" value={summary.medianWaitMs === null ? "–" : formatDuration(summary.medianWaitMs)} />
    <Tile label="Longest still waiting" value={summary.longestOpenMs === null ? "–" : formatDuration(summary.longestOpenMs)} />
  </div>
);

type TileProps = {
  readonly label: string;
  readonly value: string;
};

const Tile = ({ label, value }: TileProps): ReactElement => (
  <div className="rounded-lg border border-border bg-surface-raised px-4 py-3">
    <p className="text-xs text-ink-muted">{label}</p>
    <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
  </div>
);

/** ?people=… if given; otherwise the people you follow, or everyone. */
const selectedPeople = (query: URLSearchParams, snapshot: TeamSnapshot): readonly MemberId[] => {
  const listed = query.get("people");
  if (listed !== null) return listed.split(",").filter(isMemberId);
  if (snapshot.follows.length > 0) return snapshot.follows;
  return snapshot.members.map((member) => member.id);
};
