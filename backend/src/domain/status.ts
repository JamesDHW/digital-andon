import { STATUS_MAX_LENGTH } from "./status.constants.js";

export const normaliseStatus = (rawStatus: string): string | null => {
  const text = rawStatus.split(/\r\n|[\n\r\v\f\u0085\u2028\u2029]/u)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n").trim();
  if (text.length === 0) return null;
  return text.slice(0, STATUS_MAX_LENGTH);
};
