import type { Colour } from "./colour.js";
import type { MemberId } from "./memberId.js";

/** "app" is a person; "offline" is the server switching off someone whose Mac has been gone a while; "join" is a
 * light changed by joining or leaving someone; "item" is a light raised or lowered by the things someone is waiting on.
 * "api" only appears on older events, from when CI could pull lights. */
export type PullSource = "app" | "offline" | "join" | "item" | "api";

export type AndonEvent =
  | { readonly kind: "pull"; readonly memberId: MemberId; readonly colour: Colour; readonly status: string | null; readonly source: PullSource; readonly at: number }
  | { readonly kind: "status"; readonly memberId: MemberId; readonly status: string | null; readonly at: number }
  /** The time from someone's red to their first join is the team's response time. */
  | { readonly kind: "join"; readonly memberId: MemberId; readonly targetId: MemberId; readonly at: number }
  | { readonly kind: "leave"; readonly memberId: MemberId; readonly targetId: MemberId; readonly at: number };

export type RecordedEvent = AndonEvent & { readonly id: number };

/** Someone joining or leaving someone. */
export type JoinEvent = Extract<RecordedEvent, { readonly kind: "join" | "leave" }>;

/** The events that change a light, as opposed to who is with whom. */
export type LightEvent = Extract<RecordedEvent, { readonly kind: "pull" | "status" }>;

export const isLightEvent = (event: RecordedEvent): event is LightEvent => event.kind === "pull" || event.kind === "status";

export const isJoinEvent = (event: RecordedEvent): event is JoinEvent => event.kind === "join" || event.kind === "leave";
