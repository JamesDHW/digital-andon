import { useState, type ChangeEvent, type FormEvent, type ReactElement } from "react";

import type { TokenSummary } from "../api/schemas.js";
import { formatMoment } from "../domain/format.js";
import { useApiTokens } from "../hooks/useApiTokens.js";

type TokensPageProps = {
  readonly token: string;
  readonly onSignedOut: () => void;
};

/** Personal tokens for your own scripts and automations. Each acts only as you. */
export const TokensPage = ({ token, onSignedOut }: TokensPageProps): ReactElement => {
  const { tokens, created, message, create, revoke } = useApiTokens(token, onSignedOut);
  const hasTokens = tokens !== null && tokens.length > 0;
  return (
    <div className="max-w-3xl p-8">
      <h1 className="text-2xl font-semibold tracking-tight">API tokens</h1>
      <p className="mt-2 text-sm text-ink-secondary">
        Let your own scripts and automations add things you're waiting on, or set your context. A token acts only as you, and can't lower the light you set
        yourself.
      </p>
      {message !== null && <p className="mt-3 text-sm text-ink-secondary">{message}</p>}
      <CreateForm onCreate={create} />
      {created !== null && <CreatedNotice created={created} origin={window.location.origin} />}
      <h2 className="mt-10 mb-3 text-lg font-semibold">Your tokens</h2>
      {tokens?.length === 0 && <p className="text-sm text-ink-muted">You have no tokens yet.</p>}
      {hasTokens && (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface-raised">
          {tokens.map((summary) => (
            <TokenRow key={summary.id} summary={summary} onRevoke={revoke} />
          ))}
        </ul>
      )}
    </div>
  );
};

type CreateFormProps = {
  readonly onCreate: (name: string) => void;
};

const CreateForm = ({ onCreate }: CreateFormProps): ReactElement => {
  const [name, setName] = useState("");
  const handleName = (event: ChangeEvent<HTMLInputElement>): void => setName(event.target.value);
  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onCreate(name);
    setName("");
  };
  return (
    <form className="mt-6 flex items-end gap-3 rounded-lg border border-border bg-surface-raised p-5" onSubmit={handleSubmit}>
      <label className="block flex-1 text-sm">
        <span className="text-ink-secondary">Name</span>
        <input value={name} onChange={handleName} required maxLength={80} placeholder="GitHub sync" className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-3" />
      </label>
      <button type="submit" className="h-9 rounded-md bg-ink px-4 text-sm font-medium text-surface">
        Create token
      </button>
    </form>
  );
};

type CreatedNoticeProps = {
  readonly created: { readonly name: string; readonly token: string };
  readonly origin: string;
};

const CreatedNotice = ({ created, origin }: CreatedNoticeProps): ReactElement => {
  const example = [
    `curl -X PUT ${origin}/api/v1/items/pr-123 \\`,
    `  -H "Authorization: Bearer ${created.token}" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d '{"colour": "amber", "text": "In review: https://github.com/…/pull/123"}'`,
    "",
    `curl -X DELETE ${origin}/api/v1/items/pr-123 -H "Authorization: Bearer ${created.token}"`,
  ].join("\n");
  return (
    <div className="mt-4 rounded-lg border border-border bg-surface-sunken p-5 text-sm">
      <p className="font-medium">Copy “{created.name}” now. It won't be shown again.</p>
      <code className="mt-2 block rounded-md border border-border bg-surface px-3 py-2 break-all select-all">{created.token}</code>
      <p className="mt-4 text-ink-secondary">
        Add or update an item under a key, then clear it when you're done. The colour is how much it affects you: amber slows you down, red stops you.
      </p>
      <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-surface px-3 py-2 text-xs">{example}</pre>
    </div>
  );
};

type TokenRowProps = {
  readonly summary: TokenSummary;
  readonly onRevoke: (id: number) => void;
};

const TokenRow = ({ summary, onRevoke }: TokenRowProps): ReactElement => {
  const confirmRevoke = (): void => {
    const isConfirmed = window.confirm(`Revoke “${summary.name}”? Anything using it stops working.`);
    if (isConfirmed) {
      onRevoke(summary.id);
    }
  };
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{summary.name}</p>
        <p className="truncate text-xs text-ink-muted">
          Created {formatMoment(summary.createdAt)} · {summary.lastUsedAt === null ? "never used" : `last used ${formatMoment(summary.lastUsedAt)}`}
        </p>
      </div>
      <button type="button" onClick={confirmRevoke} className="text-sm text-ink-secondary hover:text-ink">
        Revoke
      </button>
    </li>
  );
};
