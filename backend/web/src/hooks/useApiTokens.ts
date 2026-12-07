import { useCallback, useEffect, useState } from "react";

import { AndonError, UnauthorisedError } from "@backend/errors/andonError.js";
import type { CreatedToken, TokenSummary } from "../api/schemas.js";
import { createToken, fetchTokens, revokeToken } from "../api/teamApi.js";

export type ApiTokensState = {
  readonly tokens: readonly TokenSummary[] | null;
  /** The token just made: shown once, until the page is left. */
  readonly created: CreatedToken | null;
  readonly message: string | null;
  readonly create: (name: string) => void;
  readonly revoke: (id: number) => void;
};

export const useApiTokens = (token: string, onSignedOut: () => void): ApiTokensState => {
  const [tokens, setTokens] = useState<readonly TokenSummary[] | null>(null);
  const [created, setCreated] = useState<CreatedToken | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const report = useCallback(
    (failure: AndonError): void => {
      if (failure instanceof UnauthorisedError) return onSignedOut();
      setMessage(failure.message);
    },
    [onSignedOut],
  );

  const reload = useCallback(async (): Promise<void> => {
    const loaded = await fetchTokens(token);
    if (loaded instanceof AndonError) return report(loaded);
    setTokens(loaded);
  }, [token, report]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const create = useCallback(
    (name: string) => {
      void (async () => {
        const made = await createToken(token, name);
        if (made instanceof AndonError) return report(made);
        setCreated(made);
        setMessage(null);
        await reload();
      })();
    },
    [token, report, reload],
  );

  const revoke = useCallback(
    (id: number) => {
      void (async () => {
        const revoked = await revokeToken(token, id);
        if (revoked instanceof AndonError) return report(revoked);
        setMessage("Revoked. Anything using it stops working now.");
        await reload();
      })();
    },
    [token, report, reload],
  );

  return { tokens, created, message, create, revoke };
};
