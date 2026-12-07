import type { AndonError } from "../../errors/andonError.js";
import type { MemberId } from "../../domain/memberId.js";

/** A personal token for your own scripts and automations. It acts only as the person who made it. */
export type ApiToken = {
  readonly id: number;
  readonly tokenHash: string;
  readonly memberId: MemberId;
  readonly name: string;
  readonly createdAt: number;
  readonly lastUsedAt: number | null;
};

export type ApiTokenStore = {
  readonly add: (token: Omit<ApiToken, "id">) => ApiToken | AndonError;
  readonly findByHash: (tokenHash: string) => ApiToken | null | AndonError;
  readonly listOf: (memberId: MemberId) => readonly ApiToken[] | AndonError;
  readonly touch: (id: number, at: number) => undefined | AndonError;
  readonly remove: (memberId: MemberId, id: number) => undefined | AndonError;
};
