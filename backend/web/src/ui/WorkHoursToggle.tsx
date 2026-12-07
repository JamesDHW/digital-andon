import type { ChangeEvent, ReactElement } from "react";

type WorkHoursToggleProps = {
  readonly isChecked: boolean;
  readonly onChange: (isChecked: boolean) => void;
};

/** Ticked by default: charts show Monday to Friday, 08:30 to 18:00, with nights and weekends cut out. */
export const WorkHoursToggle = ({ isChecked, onChange }: WorkHoursToggleProps): ReactElement => {
  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => onChange(event.target.checked);
  return (
    <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-raised px-3 text-sm" title="Monday to Friday, 08:30–18:00">
      <input type="checkbox" checked={isChecked} onChange={handleChange} className="accent-ink" />
      Work hours only
    </label>
  );
};
