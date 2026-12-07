import type { ReactElement } from "react";

type DayCutsProps = {
  readonly cuts: readonly number[];
  readonly top: number;
  readonly bottom: number;
};

/** A dashed line wherever a night or weekend was cut out of a work-hours chart. */
export const DayCuts = ({ cuts, top, bottom }: DayCutsProps): ReactElement => (
  <g>
    {cuts.map((cut) => (
      <line key={cut} x1={cut} x2={cut} y1={top} y2={bottom} stroke="var(--border)" strokeDasharray="3 3" />
    ))}
  </g>
);
