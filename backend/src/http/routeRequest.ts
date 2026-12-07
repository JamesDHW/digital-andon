import { handleApiDeleteItem, handleApiListItems, handleApiPutContext, handleApiPutItem } from "./apiRoutes.js";
import { handleCodeRequest, handleCodeVerify, handleDevSignIn } from "./authRoutes.js";
import { handleGoogleCallback, handleGoogleStart } from "./googleRoutes.js";
import { API_ITEM_PATH_PATTERN, API_TOKEN_PATH_PATTERN, MEMBER_PATH_PATTERN } from "./http.constants.js";
import { respondOnly, type HttpContext, type HttpOutcome } from "./httpOutcome.js";
import { notFoundResponse } from "./httpResponses.js";
import { handleGetFollows, handleGetMe, handlePatchMe, handlePutFollows } from "./meRoutes.js";
import {
  handleGetSettings,
  handleHistory,
  handleItemHistory,
  handleListEvents,
  handleListMembers,
  handlePatchSettings,
  handleRemoveMember,
  handleSnapshot,
} from "./teamRoutes.js";
import { handleCreateToken, handleListTokens, handleRevokeToken } from "./tokenRoutes.js";

/** Every JSON endpoint the team Durable Object serves; WebSocket upgrades are handled by the runtime. */
export const routeRequest = async (context: HttpContext): Promise<HttpOutcome> => {
  const route = `${context.request.method} ${context.url.pathname}`;
  switch (route) {
    case "POST /auth/code/request":
      return handleCodeRequest(context);
    case "POST /auth/code/verify":
      return handleCodeVerify(context);
    case "GET /auth/google/start":
      return handleGoogleStart(context);
    case "GET /auth/google/callback":
      return handleGoogleCallback(context);
    case "GET /me":
      return handleGetMe(context);
    case "PATCH /me":
      return handlePatchMe(context);
    case "GET /me/follows":
      return handleGetFollows(context);
    case "PUT /me/follows":
      return handlePutFollows(context);
    case "GET /me/tokens":
      return handleListTokens(context);
    case "POST /me/tokens":
      return handleCreateToken(context);
    case "GET /team/members":
      return handleListMembers(context);
    case "GET /team/settings":
      return handleGetSettings(context);
    case "PATCH /team/settings":
      return handlePatchSettings(context);
    case "GET /team/events":
      return handleListEvents(context);
    case "GET /team/snapshot":
      return handleSnapshot(context);
    case "GET /team/history":
      return handleHistory(context);
    case "GET /team/items":
      return handleItemHistory(context);
    case "GET /api/v1/items":
      return handleApiListItems(context);
    case "PUT /api/v1/context":
      return handleApiPutContext(context);
    case "POST /dev/sign-in":
      return handleDevSignIn(context);
    default:
      return routeParameterisedRequest(context);
  }
};

const routeParameterisedRequest = async (context: HttpContext): Promise<HttpOutcome> => {
  const memberId = MEMBER_PATH_PATTERN.exec(context.url.pathname)?.[1];
  const isMemberRemoval = context.request.method === "DELETE" && memberId !== undefined;
  if (isMemberRemoval) return handleRemoveMember(context, decodeURIComponent(memberId));

  const tokenId = API_TOKEN_PATH_PATTERN.exec(context.url.pathname)?.[1];
  const isTokenRevocation = context.request.method === "DELETE" && tokenId !== undefined;
  if (isTokenRevocation) return handleRevokeToken(context, tokenId);

  const itemKey = API_ITEM_PATH_PATTERN.exec(context.url.pathname)?.[1];
  if (itemKey === undefined) return respondOnly(notFoundResponse());
  return routeApiItemRequest(context, itemKey);
};

const routeApiItemRequest = async (context: HttpContext, itemKey: string): Promise<HttpOutcome> => {
  switch (context.request.method) {
    case "PUT":
      return handleApiPutItem(context, itemKey);
    case "DELETE":
      return handleApiDeleteItem(context, itemKey);
    default:
      return respondOnly(notFoundResponse());
  }
};
