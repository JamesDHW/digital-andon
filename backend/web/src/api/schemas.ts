import { z } from "zod";

import { colourSchema, itemColourSchema, memberIdSchema } from "@backend/protocol/fieldSchemas.js";

const memberSchema = z.object({
  id: memberIdSchema,
  name: z.string(),
  email: z.string(),
  avatarUrl: z.string().nullable(),
  role: z.enum(["member", "admin"]),
  joinedAt: z.number(),
});

/** Older servers don't send who someone is with; that reads as nobody. */
const lightSchema = z.object({
  memberId: memberIdSchema,
  colour: colourSchema,
  ownColour: colourSchema,
  status: z.string().nullable(),
  since: z.number(),
  helping: memberIdSchema.nullable().default(null),
});

const itemSchema = z.object({
  id: z.number(),
  memberId: memberIdSchema,
  colour: itemColourSchema,
  text: z.string(),
  key: z.string().nullable(),
  source: z.string(),
  createdAt: z.number(),
});

const lightChangeSchema = z.object({ at: z.number(), colour: colourSchema, status: z.string().nullable() });

const joinChangeSchema = z.object({ at: z.number(), kind: z.enum(["join", "leave"]), helperId: memberIdSchema, targetId: memberIdSchema });

export const snapshotSchema = z.object({
  teamName: z.string(),
  you: memberIdSchema,
  members: z.array(memberSchema),
  lights: z.array(lightSchema),
  items: z.array(itemSchema),
  follows: z.array(memberIdSchema),
  online: z.array(memberIdSchema),
});

/** The socket messages the web app uses; anything else (errors, newer kinds) is ignored. */
export const liveMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("hello"),
    you: memberIdSchema,
    members: z.array(memberSchema),
    lights: z.array(lightSchema),
    items: z.array(itemSchema),
    follows: z.array(memberIdSchema),
    online: z.array(memberIdSchema),
  }),
  z.object({ type: z.literal("light"), light: lightSchema }),
  z.object({ type: z.literal("items"), memberId: memberIdSchema, items: z.array(itemSchema) }),
  z.object({ type: z.literal("presence"), memberId: memberIdSchema, isOnline: z.boolean() }),
  z.object({ type: z.literal("member"), member: memberSchema }),
  z.object({ type: z.literal("memberRemoved"), memberId: memberIdSchema }),
  z.object({ type: z.literal("follows"), memberIds: z.array(memberIdSchema) }),
]);

export const historySchema = z.object({
  from: z.number(),
  to: z.number(),
  members: z.array(z.object({ memberId: memberIdSchema, start: lightChangeSchema, changes: z.array(lightChangeSchema), joins: z.array(joinChangeSchema) })),
  isTruncated: z.boolean(),
});

export const itemHistorySchema = z.object({
  from: z.number(),
  to: z.number(),
  items: z.array(itemSchema.extend({ dismissedAt: z.number().nullable() })),
  isTruncated: z.boolean(),
});

const tokenSummarySchema = z.object({ id: z.number(), name: z.string(), createdAt: z.number(), lastUsedAt: z.number().nullable() });

export const tokenListSchema = z.object({ tokens: z.array(tokenSummarySchema) });

export const createdTokenSchema = tokenSummarySchema.extend({ token: z.string() });

export const settingsSchema = z.object({ teamName: z.string(), allowedDomains: z.array(z.string()) });

export const errorBodySchema = z.object({ message: z.string() });

export type History = z.infer<typeof historySchema>;
export type ItemHistory = z.infer<typeof itemHistorySchema>;
export type TokenSummary = z.infer<typeof tokenSummarySchema>;
export type CreatedToken = z.infer<typeof createdTokenSchema>;
export type JoinChange = z.infer<typeof joinChangeSchema>;
export type TeamSettings = z.infer<typeof settingsSchema>;
