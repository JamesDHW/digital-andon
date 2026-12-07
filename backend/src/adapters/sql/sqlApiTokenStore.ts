import { z } from "zod";

import { AndonError } from "../../errors/andonError.js";
import type { ApiToken, ApiTokenStore } from "../../application/ports/apiTokenStore.js";
import { memberIdSchema } from "../../protocol/fieldSchemas.js";
import { API_TOKEN_COLUMNS } from "./sql.constants.js";
import { runStatement, selectFirstRow, selectRows, type SqlExecutor } from "./sqlExecutor.js";

const apiTokenRowSchema = z
  .object({ id: z.number(), token_hash: z.string(), member_id: memberIdSchema, name: z.string(), created_at: z.number(), last_used_at: z.number().nullable() })
  .transform((row): ApiToken => ({
    id: row.id,
    tokenHash: row.token_hash,
    memberId: row.member_id,
    name: row.name,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
  }));

export const createSqlApiTokenStore = (sql: SqlExecutor): ApiTokenStore => ({
  add: (token) => {
    const row = selectFirstRow(
      sql,
      apiTokenRowSchema,
      `INSERT INTO api_tokens (token_hash, member_id, name, created_at, last_used_at) VALUES (?, ?, ?, ?, ?) RETURNING ${API_TOKEN_COLUMNS}`,
      token.tokenHash,
      token.memberId,
      token.name,
      token.createdAt,
      token.lastUsedAt,
    );
    if (row instanceof Error) return row;
    if (row === null) return new AndonError("storage-failed", "The token wasn't saved.");
    return row;
  },
  findByHash: (tokenHash) => selectFirstRow(sql, apiTokenRowSchema, `SELECT ${API_TOKEN_COLUMNS} FROM api_tokens WHERE token_hash = ?`, tokenHash),
  listOf: (memberId) => selectRows(sql, apiTokenRowSchema, `SELECT ${API_TOKEN_COLUMNS} FROM api_tokens WHERE member_id = ? ORDER BY created_at`, memberId),
  touch: (id, at) => runStatement(sql, "UPDATE api_tokens SET last_used_at = ? WHERE id = ?", at, id),
  remove: (memberId, id) => runStatement(sql, "DELETE FROM api_tokens WHERE member_id = ? AND id = ?", memberId, id),
});
