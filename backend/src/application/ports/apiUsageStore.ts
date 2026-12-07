import type { AndonError } from "../../errors/andonError.js";
import type { MemberId } from "../../domain/memberId.js";

/** How many changes someone's tokens have made since the window started. */
export type ApiUsage = {
  readonly windowStart: number;
  readonly writes: number;
};

export type ApiUsageStore = {
  readonly find: (memberId: MemberId) => ApiUsage | null | AndonError;
  readonly save: (memberId: MemberId, usage: ApiUsage) => undefined | AndonError;
};
