import { z } from "zod";

import type { ApiUsage, ApiUsageStore } from "../../application/ports/apiUsageStore.js";
import { runStatement, selectFirstRow, type SqlExecutor } from "./sqlExecutor.js";

const usageRowSchema = z.object({ window_start: z.number(), writes: z.number() }).transform((row): ApiUsage => ({ windowStart: row.window_start, writes: row.writes }));

export const createSqlApiUsageStore = (sql: SqlExecutor): ApiUsageStore => ({
  find: (memberId) => selectFirstRow(sql, usageRowSchema, "SELECT window_start, writes FROM api_usage WHERE member_id = ?", memberId),
  save: (memberId, usage) =>
    runStatement(sql, "INSERT OR REPLACE INTO api_usage (member_id, window_start, writes) VALUES (?, ?, ?)", memberId, usage.windowStart, usage.writes),
});
