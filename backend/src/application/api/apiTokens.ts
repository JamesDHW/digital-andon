import { InvalidRequestError, NotFoundError, UnauthorisedError, type AndonError } from "../../errors/andonError.js";
import type { Member } from "../../domain/member.js";
import type { AuthDependencies } from "../auth/authDependencies.js";
import type { ApiToken } from "../ports/apiTokenStore.js";
import { API_TOKEN_PREFIX, API_TOKENS_MAX_PER_MEMBER } from "./api.constants.js";

/** What the web app shows about a token: never the token or its hash. */
export type ApiTokenSummary = {
  readonly id: number;
  readonly name: string;
  readonly createdAt: number;
  readonly lastUsedAt: number | null;
};

export type CreatedApiToken = ApiTokenSummary & {
  /** Shown once, when it's made. Only its hash is kept. */
  readonly token: string;
};

export type ApiCaller = {
  readonly member: Member;
  readonly token: ApiToken;
};

export const createApiToken = async (dependencies: AuthDependencies, member: Member, name: string): Promise<CreatedApiToken | AndonError> => {
  const existing = dependencies.apiTokens.listOf(member.id);
  if (existing instanceof Error) return existing;
  if (existing.length >= API_TOKENS_MAX_PER_MEMBER) return new InvalidRequestError(`You already have ${API_TOKENS_MAX_PER_MEMBER} tokens. Revoke one first.`);

  const token = `${API_TOKEN_PREFIX}${dependencies.secrets.createToken()}`;
  const saved = dependencies.apiTokens.add({ tokenHash: await dependencies.secrets.hash(token), memberId: member.id, name, createdAt: dependencies.now(), lastUsedAt: null });
  if (saved instanceof Error) return saved;
  return { ...summarise(saved), token };
};

export const listApiTokens = (dependencies: AuthDependencies, member: Member): readonly ApiTokenSummary[] | AndonError => {
  const tokens = dependencies.apiTokens.listOf(member.id);
  if (tokens instanceof Error) return tokens;
  return tokens.map(summarise);
};

export const revokeApiToken = (dependencies: AuthDependencies, member: Member, id: number): undefined | AndonError => {
  const tokens = dependencies.apiTokens.listOf(member.id);
  if (tokens instanceof Error) return tokens;
  const isOwnToken = tokens.some((token) => token.id === id);
  if (!isOwnToken) return new NotFoundError("You have no token with that id.");
  return dependencies.apiTokens.remove(member.id, id);
};

/** API tokens are kept apart from the Mac app's device tokens: one can't be used where the other is expected. */
export const authenticateApiToken = async (dependencies: AuthDependencies, rawToken: string): Promise<ApiCaller | AndonError> => {
  if (!rawToken.startsWith(API_TOKEN_PREFIX)) return new UnauthorisedError();
  const token = dependencies.apiTokens.findByHash(await dependencies.secrets.hash(rawToken));
  if (token instanceof Error) return token;
  if (token === null) return new UnauthorisedError();

  const member = dependencies.members.find(token.memberId);
  if (member instanceof Error) return member;
  if (member === null) return new UnauthorisedError();

  const touched = dependencies.apiTokens.touch(token.id, dependencies.now());
  if (touched instanceof Error) return touched;
  return { member, token };
};

const summarise = (token: ApiToken): ApiTokenSummary => ({ id: token.id, name: token.name, createdAt: token.createdAt, lastUsedAt: token.lastUsedAt });
