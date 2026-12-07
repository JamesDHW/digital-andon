import type { Colour } from "./colour.js";
import { effectiveColour, type ItemColour } from "./item.js";
import type { Light } from "./light.js";

export type PullRequest = {
  readonly colour: Colour;
  /** Omitted keeps the current status; null clears it. */
  readonly status: string | null | undefined;
  readonly at: number;
};

/** Changes your own light. What everyone sees is the higher of it and your items (raisedTo), and a different colour
 * there starts a new period. Your status stays with you through amber, red and off, and clears whenever you go back
 * to green yourself. */
export const pullCord = (light: Light, request: PullRequest, raisedTo: ItemColour | null = null): Light => {
  const requestedStatus = request.status === undefined ? light.status : request.status;
  const isBackToGreen = request.colour === "green" && light.ownColour !== "green";
  const status = isBackToGreen ? null : requestedStatus;
  const colour = effectiveColour(request.colour, raisedTo);
  const since = colour === light.colour ? light.since : request.at;
  return { memberId: light.memberId, colour, ownColour: request.colour, status, since };
};

/** Items changed: your own light stays as it is, and what everyone sees follows the highest item. */
export const raiseLight = (light: Light, raisedTo: ItemColour | null, at: number): Light => {
  const colour = effectiveColour(light.ownColour, raisedTo);
  if (colour === light.colour) return light;
  return { ...light, colour, since: at };
};
