import { useEffect, useState } from "react";

import type { Item } from "@backend/domain/item.js";
import { isMemberId, type MemberId } from "@backend/domain/memberId.js";
import { AndonError, UnauthorisedError } from "@backend/errors/andonError.js";
import type { ItemHistory } from "../api/schemas.js";
import { fetchItemHistory } from "../api/teamApi.js";
import { resolveWindow, windowFromQuery, windowToQuery, type TimeWindow } from "../domain/timeRange.js";

export type ItemHistoryState = {
  readonly history: ItemHistory | null;
  readonly isLoading: boolean;
  readonly problem: string | null;
};

/** Loads the items open during a window, and loads again whenever anyone's open items change on the socket. */
export const useItemHistory = (
  token: string,
  window: TimeWindow,
  memberIds: readonly MemberId[],
  openItems: readonly Item[],
  liveSince: number | null,
  onSignedOut: () => void,
): ItemHistoryState => {
  const [state, setState] = useState<ItemHistoryState>({ history: null, isLoading: true, problem: null });
  // Plain values, so a new array or window object with the same contents doesn't reload.
  const memberKey = memberIds.join(",");
  const windowKey = new URLSearchParams(windowToQuery(window)).toString();
  const openKey = openItems.map((open) => `${String(open.id)}:${open.colour}:${open.text}`).join("\n");

  useEffect(() => {
    if (liveSince === null) return undefined;
    const cancellation = new AbortController();
    const load = async (): Promise<void> => {
      setState((previous) => ({ ...previous, isLoading: previous.history === null }));
      const range = resolveWindow(windowFromQuery(new URLSearchParams(windowKey)), Date.now());
      const history = await fetchItemHistory(token, range, memberKey.split(",").filter(isMemberId));
      if (cancellation.signal.aborted) return;
      if (history instanceof UnauthorisedError) return onSignedOut();
      if (history instanceof AndonError) return setState({ history: null, isLoading: false, problem: history.message });
      setState({ history, isLoading: false, problem: null });
    };
    void load();
    return () => {
      cancellation.abort();
    };
  }, [token, windowKey, memberKey, openKey, liveSince, onSignedOut]);

  return state;
};
