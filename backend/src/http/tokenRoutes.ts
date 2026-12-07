import { createApiToken, listApiTokens, revokeApiToken } from "../application/api/apiTokens.js";
import { authenticatedMember } from "./authenticatedMember.js";
import { respondOnly, type HttpContext, type HttpOutcome } from "./httpOutcome.js";
import { errorResponse, jsonResponse, noContentResponse } from "./httpResponses.js";
import { parseJsonBody } from "./requestBody.js";
import { apiTokenBodySchema } from "./requestSchemas.js";

/** GET /me/tokens: your personal API tokens, without the tokens themselves. */
export const handleListTokens = async (context: HttpContext): Promise<HttpOutcome> => {
  const member = await authenticatedMember(context);
  if (member instanceof Error) return respondOnly(errorResponse(member));

  const tokens = listApiTokens(context.dependencies, member);
  if (tokens instanceof Error) return respondOnly(errorResponse(tokens));
  return respondOnly(jsonResponse({ tokens }));
};

/** POST /me/tokens: the answer is the only time the token is shown. */
export const handleCreateToken = async (context: HttpContext): Promise<HttpOutcome> => {
  const member = await authenticatedMember(context);
  if (member instanceof Error) return respondOnly(errorResponse(member));
  const body = await parseJsonBody(context.request, apiTokenBodySchema);
  if (body instanceof Error) return respondOnly(errorResponse(body));

  const created = await createApiToken(context.dependencies, member, body.name);
  if (created instanceof Error) return respondOnly(errorResponse(created));
  return respondOnly(jsonResponse(created, 201));
};

export const handleRevokeToken = async (context: HttpContext, rawId: string): Promise<HttpOutcome> => {
  const member = await authenticatedMember(context);
  if (member instanceof Error) return respondOnly(errorResponse(member));

  const revoked = revokeApiToken(context.dependencies, member, Number(rawId));
  if (revoked instanceof Error) return respondOnly(errorResponse(revoked));
  return respondOnly(noContentResponse());
};
