import type { AndonErrorCode } from "../errors/andonError.js";
import type { Item } from "../domain/item.js";
import type { Member } from "../domain/member.js";
import type { MemberId } from "../domain/memberId.js";
import type { WireLight } from "./wireLight.js";

export type ServerMessage =
  | {
      readonly type: "hello";
      readonly you: MemberId;
      readonly members: readonly Member[];
      readonly lights: readonly WireLight[];
      /** Every open item on the team, most blocking first within each person. */
      readonly items: readonly Item[];
      readonly follows: readonly MemberId[];
      readonly online: readonly MemberId[];
      readonly serverTime: number;
    }
  | { readonly type: "light"; readonly light: WireLight }
  /** Someone's whole list of open items, most blocking first: it replaces what the client had for them. */
  | { readonly type: "items"; readonly memberId: MemberId; readonly items: readonly Item[] }
  | { readonly type: "presence"; readonly memberId: MemberId; readonly isOnline: boolean }
  | { readonly type: "member"; readonly member: Member }
  | { readonly type: "memberRemoved"; readonly memberId: MemberId }
  | { readonly type: "follows"; readonly memberIds: readonly MemberId[] }
  | { readonly type: "error"; readonly code: AndonErrorCode; readonly message: string };

export type Audience = { readonly kind: "everyone" } | { readonly kind: "member"; readonly memberId: MemberId };

/** A message the runtime must send to every open socket in its audience. */
export type Delivery = {
  readonly audience: Audience;
  readonly message: ServerMessage;
};

export const toEveryone = (message: ServerMessage): Delivery => ({ audience: { kind: "everyone" }, message });

export const toMember = (memberId: MemberId, message: ServerMessage): Delivery => ({
  audience: { kind: "member", memberId },
  message,
});
