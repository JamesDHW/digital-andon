import type { MemberId } from "../../domain/memberId.js";
import type { ApiTokenStore } from "../ports/apiTokenStore.js";
import type { ApiUsageStore } from "../ports/apiUsageStore.js";
import type { CredentialStore } from "../ports/credentialStore.js";
import type { GoogleIdentity } from "../ports/googleIdentity.js";
import type { Mailer } from "../ports/mailer.js";
import type { Secrets } from "../ports/secrets.js";
import type { SettingsStore } from "../ports/settingsStore.js";
import type { TeamDependencies } from "../teamDependencies.js";

export type AuthDependencies = TeamDependencies & {
  readonly credentials: CredentialStore;
  readonly apiTokens: ApiTokenStore;
  readonly apiUsage: ApiUsageStore;
  readonly settings: SettingsStore;
  readonly secrets: Secrets;
  readonly mailer: Mailer;
  /** The https origin Google's redirect and the web app point at. */
  readonly publicOrigin: string;
  /** The one address allowed to create the first admin on an empty team. */
  readonly bootstrapAdminEmail: string | null;
  /** Null when this deployment has no Google OAuth client configured. */
  readonly google: GoogleIdentity | null;
};

export type SignedInDevice = {
  readonly deviceToken: string;
  readonly memberId: MemberId;
};
