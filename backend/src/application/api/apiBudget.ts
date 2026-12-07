import { AndonError } from "../../errors/andonError.js";
import type { MemberId } from "../../domain/memberId.js";
import type { Delivery } from "../../protocol/serverMessage.js";
import type { AuthDependencies } from "../auth/authDependencies.js";
import type { ApiUsage } from "../ports/apiUsageStore.js";
import { API_USAGE_WINDOW_MS, API_WRITES_PER_WINDOW } from "./api.constants.js";

/** Runs a change made through the API, unless the person's tokens have used up this hour's changes.
 * Only a change that tells someone something counts, so a looping script that repeats itself costs nothing. */
export const withinApiBudget = <Outcome>(
  dependencies: AuthDependencies,
  memberId: MemberId,
  change: () => Outcome | AndonError,
  deliveriesOf: (outcome: Outcome) => readonly Delivery[],
): Outcome | AndonError => {
  const usage = currentUsage(dependencies, memberId);
  if (usage instanceof Error) return usage;
  if (usage.writes >= API_WRITES_PER_WINDOW) return new AndonError("rate-limited", `Your tokens can make ${API_WRITES_PER_WINDOW} changes an hour. Try again later.`);

  const outcome = change();
  const isUncounted = outcome instanceof AndonError || deliveriesOf(outcome).length === 0;
  if (isUncounted) return outcome;
  const recorded = dependencies.apiUsage.save(memberId, { windowStart: usage.windowStart, writes: usage.writes + 1 });
  if (recorded instanceof Error) return recorded;
  return outcome;
};

const currentUsage = (dependencies: AuthDependencies, memberId: MemberId): ApiUsage | AndonError => {
  const now = dependencies.now();
  const usage = dependencies.apiUsage.find(memberId);
  if (usage instanceof Error) return usage;
  const isWindowOver = usage === null || now - usage.windowStart >= API_USAGE_WINDOW_MS;
  return isWindowOver ? { windowStart: now, writes: 0 } : usage;
};
