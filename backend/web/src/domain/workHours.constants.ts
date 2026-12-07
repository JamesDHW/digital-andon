/** "Work hours only": Monday to Friday, 08:30 to 18:00 in the viewer's own time zone. */
export const WORK_DAY_START_MINUTES = 8 * 60 + 30;
export const WORK_DAY_END_MINUTES = 18 * 60;
/** Date#getDay values: Monday to Friday. */
export const WORK_WEEKDAYS: readonly number[] = [1, 2, 3, 4, 5];
/** The address says ?hours=all when the box is unticked; work hours are the default. */
export const ALL_HOURS_QUERY_VALUE = "all";
