import type { ReactElement } from "react";

import { ITEM_AXIS_HEIGHT, ITEM_FACE_SIZE, ITEM_LANE_PADDING, ITEM_ROW_HEIGHT } from "../domain/chart.constants.js";
import { layoutChart, type ChartLayout } from "../domain/chartLayout.js";
import { formatDuration, formatMoment } from "../domain/format.js";
import type { ItemBar, ItemLane } from "../domain/itemHistory.js";
import { lightName } from "../domain/lightNames.js";
import type { TimeRange } from "../domain/timeRange.js";
import { Avatar } from "./Avatar.js";
import { DayCuts } from "./DayCuts.js";
import { Hint } from "./Hint.js";
import { LinkedText } from "./LinkedText.js";
import { BAND_FILL, SIGNAL_COLOUR } from "./ui.constants.js";

type ItemsChartProps = {
  readonly lanes: readonly ItemLane[];
  readonly range: TimeRange;
  readonly isWorkHoursOnly: boolean;
  readonly now: number;
  readonly width: number;
};

/** One lane per person. Each item is a bar from when it was added to when it was dismissed, stacked so the lane's
 * height at any moment is how many things they were waiting on. Hover a bar for what it was. */
export const ItemsChart = ({ lanes, range, isWorkHoursOnly, now, width }: ItemsChartProps): ReactElement => {
  const layout = layoutChart(range, width, isWorkHoursOnly);
  const tops = lanes.map((_, index) => totalHeight(lanes.slice(0, index)));
  const height = totalHeight(lanes) + ITEM_AXIS_HEIGHT;
  return (
    <div className="relative" style={{ width: layout.width, height }} role="img" aria-label="What people were waiting on over time">
      {lanes.map((lane, index) => (
        <Lane key={lane.member.id} lane={lane} top={tops[index] ?? 0} layout={layout} now={now} />
      ))}
      <svg className="pointer-events-none absolute inset-0" width={layout.width} height={height}>
        <DayCuts cuts={layout.cuts} top={0} bottom={height - ITEM_AXIS_HEIGHT} />
        {layout.ticks.map((tick) => (
          <text key={tick.x} x={tick.x} y={height - ITEM_AXIS_HEIGHT + 18} textAnchor="middle" fontSize={11} fill="var(--ink-muted)">
            {tick.label}
          </text>
        ))}
      </svg>
    </div>
  );
};

const laneHeight = (lane: ItemLane): number => lane.rows * ITEM_ROW_HEIGHT + 2 * ITEM_LANE_PADDING;

const totalHeight = (lanes: readonly ItemLane[]): number => lanes.reduce((sum, lane) => sum + laneHeight(lane), 0);

type LaneProps = {
  readonly lane: ItemLane;
  readonly top: number;
  readonly layout: ChartLayout;
  readonly now: number;
};

const Lane = ({ lane, top, layout, now }: LaneProps): ReactElement => {
  const height = laneHeight(lane);
  return (
    <div className="absolute left-0 border-b border-border" style={{ top, height, width: layout.width }}>
      <Hint content={lane.member.name}>
        <span className="absolute rounded-full" style={{ left: (layout.plotLeft - ITEM_FACE_SIZE) / 2, top: (height - ITEM_FACE_SIZE) / 2 }}>
          <Avatar member={lane.member} colour={null} size={ITEM_FACE_SIZE} isBreathing={false} isFaded={false} />
        </span>
      </Hint>
      {lane.bars.map((bar) => (
        <Bar key={bar.waitingOn.id} bar={bar} layout={layout} now={now} />
      ))}
    </div>
  );
};

type BarProps = {
  readonly bar: ItemBar;
  readonly layout: ChartLayout;
  readonly now: number;
};

const Bar = ({ bar, layout, now }: BarProps): ReactElement => {
  const left = layout.x(bar.from);
  const width = Math.max(2, layout.x(bar.to) - left);
  return (
    <Hint content={<BarDetails bar={bar} now={now} />}>
      <span
        className="absolute truncate rounded-sm px-1.5 text-xs text-ink-secondary"
        style={{
          left,
          width,
          top: ITEM_LANE_PADDING + bar.row * ITEM_ROW_HEIGHT + 1,
          height: ITEM_ROW_HEIGHT - 2,
          lineHeight: `${String(ITEM_ROW_HEIGHT - 2)}px`,
          background: BAND_FILL[bar.waitingOn.colour],
          borderLeft: `3px solid ${SIGNAL_COLOUR[bar.waitingOn.colour]}`,
        }}
      >
        {bar.waitingOn.text}
      </span>
    </Hint>
  );
};

type BarDetailsProps = {
  readonly bar: ItemBar;
  readonly now: number;
};

const BarDetails = ({ bar, now }: BarDetailsProps): ReactElement => {
  const closedAt = bar.waitingOn.dismissedAt ?? now;
  return (
    <span className="block">
      <span className="block font-medium break-words">
        <LinkedText text={bar.waitingOn.text} />
      </span>
      <span className="block text-ink-secondary">
        {lightName(bar.waitingOn.colour)} · {bar.isOpen ? "waiting" : "waited"} {formatDuration(closedAt - bar.waitingOn.createdAt)}
      </span>
      <span className="block text-ink-secondary">
        {formatMoment(bar.waitingOn.createdAt)} – {bar.isOpen ? "still open" : formatMoment(closedAt)}
      </span>
      {bar.waitingOn.source !== "app" && <span className="block text-ink-muted">Added by {bar.waitingOn.source}</span>}
    </span>
  );
};
