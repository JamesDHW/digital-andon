import type { Colour } from "./colour.js";
import type { MemberId } from "./memberId.js";

export type Light = {
  readonly memberId: MemberId;
  /** What everyone sees: the higher of your own light and your items. */
  readonly colour: Colour;
  /** The light you set yourself. The same as colour unless an item holds it higher. */
  readonly ownColour: Colour;
  readonly status: string | null;
  readonly since: number;
};

export const createInitialLight = (memberId: MemberId, at: number): Light => ({
  memberId,
  colour: "green",
  ownColour: "green",
  status: null,
  since: at,
});
