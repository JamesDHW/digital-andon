import { z } from "zod";

import { AndonError } from "../../errors/andonError.js";
import type { ItemStore, StoredItem } from "../../application/ports/itemStore.js";
import type { Item } from "../../domain/item.js";
import { memberIdSchema } from "../../protocol/fieldSchemas.js";
import { ITEM_COLUMNS, MEMBER_ID_LIST } from "./sql.constants.js";
import { runStatement, selectFirstRow, selectRows, type SqlExecutor } from "./sqlExecutor.js";

const itemRowSchema = z
  .object({
    id: z.number(),
    member_id: memberIdSchema,
    colour: z.enum(["amber", "red"]),
    text: z.string(),
    item_key: z.string().nullable(),
    source: z.string(),
    created_at: z.number(),
    dismissed_at: z.number().nullable(),
  })
  .transform((row): StoredItem => ({
    id: row.id,
    memberId: row.member_id,
    colour: row.colour,
    text: row.text,
    key: row.item_key,
    source: row.source,
    createdAt: row.created_at,
    dismissedAt: row.dismissed_at,
  }));

const toItem = (stored: StoredItem): Item => ({
  id: stored.id,
  memberId: stored.memberId,
  colour: stored.colour,
  text: stored.text,
  key: stored.key,
  source: stored.source,
  createdAt: stored.createdAt,
});

export const createSqlItemStore = (sql: SqlExecutor): ItemStore => ({
  listOpen: () => openItems(sql, `SELECT ${ITEM_COLUMNS} FROM items WHERE dismissed_at IS NULL ORDER BY id`),
  listOpenOf: (memberId) => openItems(sql, `SELECT ${ITEM_COLUMNS} FROM items WHERE member_id = ? AND dismissed_at IS NULL ORDER BY id`, memberId),
  findOpen: (memberId, itemId) => {
    const row = selectFirstRow(sql, itemRowSchema, `SELECT ${ITEM_COLUMNS} FROM items WHERE member_id = ? AND id = ? AND dismissed_at IS NULL`, memberId, itemId);
    if (row instanceof Error) return row;
    if (row === null) return null;
    return toItem(row);
  },
  findByKey: (memberId, key) => selectFirstRow(sql, itemRowSchema, `SELECT ${ITEM_COLUMNS} FROM items WHERE member_id = ? AND item_key = ?`, memberId, key),
  add: (newItem) => {
    const row = selectFirstRow(
      sql,
      itemRowSchema,
      `INSERT INTO items (member_id, colour, text, item_key, source, created_at, dismissed_at) VALUES (?, ?, ?, ?, ?, ?, NULL) RETURNING ${ITEM_COLUMNS}`,
      newItem.memberId,
      newItem.colour,
      newItem.text,
      newItem.key,
      newItem.source,
      newItem.createdAt,
    );
    if (row instanceof Error) return row;
    if (row === null) return new AndonError("storage-failed", "The item wasn't saved.");
    return toItem(row);
  },
  update: (memberId, itemId, change) =>
    runStatement(sql, "UPDATE items SET colour = ?, text = ? WHERE member_id = ? AND id = ? AND dismissed_at IS NULL", change.colour, change.text, memberId, itemId),
  dismiss: (memberId, itemId, at) => runStatement(sql, "UPDATE items SET dismissed_at = ? WHERE member_id = ? AND id = ? AND dismissed_at IS NULL", at, memberId, itemId),
  dismissAllOf: (memberId, at) => runStatement(sql, "UPDATE items SET dismissed_at = ? WHERE member_id = ? AND dismissed_at IS NULL", at, memberId),
  releaseKey: (memberId, key) => runStatement(sql, "UPDATE items SET item_key = NULL WHERE member_id = ? AND item_key = ? AND dismissed_at IS NOT NULL", memberId, key),
  listDuring: (memberIds, during, limit) =>
    selectRows(
      sql,
      itemRowSchema,
      `SELECT ${ITEM_COLUMNS} FROM items WHERE member_id IN ${MEMBER_ID_LIST} AND created_at < ? AND (dismissed_at IS NULL OR dismissed_at >= ?) ORDER BY created_at DESC LIMIT ?`,
      JSON.stringify(memberIds),
      during.to,
      during.from,
      limit,
    ),
});

const openItems = (sql: SqlExecutor, query: string, ...bindings: string[]): readonly Item[] | AndonError => {
  const rows = selectRows(sql, itemRowSchema, query, ...bindings);
  if (rows instanceof Error) return rows;
  return rows.map(toItem);
};
