import { z } from "zod";

import type { AndonError } from "../../errors/andonError.js";
import type { LightStore } from "../../application/ports/lightStore.js";
import type { Light } from "../../domain/light.js";
import { colourSchema, memberIdSchema } from "../../protocol/fieldSchemas.js";
import { runStatement, selectFirstRow, selectRows, type SqlExecutor } from "./sqlExecutor.js";
import { LIGHT_COLUMNS, LIGHT_SELECT } from "./sql.constants.js";

const lightRowSchema = z
  .object({ member_id: memberIdSchema, colour: colourSchema, topic: z.string().nullable(), since: z.number(), own_colour: colourSchema.nullable() })
  .transform((row): Light => ({
    memberId: row.member_id,
    colour: row.colour,
    ownColour: row.own_colour ?? row.colour,
    status: row.topic,
    since: row.since,
  }));

export const createSqlLightStore = (sql: SqlExecutor): LightStore => ({
  list: () => selectRows(sql, lightRowSchema, LIGHT_SELECT),
  find: (memberId) => selectFirstRow(sql, lightRowSchema, `${LIGHT_SELECT} WHERE lights.member_id = ?`, memberId),
  save: (light) => saveLight(sql, light),
});

const saveLight = (sql: SqlExecutor, light: Light): undefined | AndonError => {
  const saved = runStatement(
    sql,
    `INSERT OR REPLACE INTO lights (${LIGHT_COLUMNS}) VALUES (?, ?, ?, ?)`,
    light.memberId,
    light.colour,
    light.status,
    light.since,
  );
  if (saved instanceof Error) return saved;
  if (light.ownColour === light.colour) return runStatement(sql, "DELETE FROM own_lights WHERE member_id = ?", light.memberId);
  return runStatement(sql, "INSERT OR REPLACE INTO own_lights (member_id, colour) VALUES (?, ?)", light.memberId, light.ownColour);
};
