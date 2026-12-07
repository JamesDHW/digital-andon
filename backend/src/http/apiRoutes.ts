import { withinApiBudget } from "../application/api/apiBudget.js";
import { authenticateApiToken, type ApiCaller } from "../application/api/apiTokens.js";
import { clearKeyedItem, putKeyedItem } from "../application/items/itemCommands.js";
import { setLightStatus } from "../application/lightCommands.js";
import { ITEM_KEY_PATTERN } from "../domain/item.constants.js";
import { sortItems } from "../domain/item.js";
import { InvalidRequestError, UnauthorisedError, type AndonError } from "../errors/andonError.js";
import type { Delivery } from "../protocol/serverMessage.js";
import { respondOnly, type HttpContext, type HttpOutcome } from "./httpOutcome.js";
import { errorResponse, jsonResponse, noContentResponse } from "./httpResponses.js";
import { bearerToken, parseJsonBody } from "./requestBody.js";
import { apiContextBodySchema, apiItemBodySchema } from "./requestSchemas.js";

/** GET /api/v1/items: your open items, most blocking first. */
export const handleApiListItems = async (context: HttpContext): Promise<HttpOutcome> => {
  const caller = await apiCaller(context);
  if (caller instanceof Error) return respondOnly(errorResponse(caller));

  const items = context.dependencies.items.listOpenOf(caller.member.id);
  if (items instanceof Error) return respondOnly(errorResponse(items));
  return respondOnly(jsonResponse({ items: sortItems(items) }));
};

/** PUT /api/v1/items/:key adds or updates your item under that key. If you dismissed it, it stays dismissed until
 * the automation clears the key, and the answer says so. */
export const handleApiPutItem = async (context: HttpContext, rawKey: string): Promise<HttpOutcome> => {
  const caller = await apiCaller(context);
  if (caller instanceof Error) return respondOnly(errorResponse(caller));
  const key = itemKey(rawKey);
  if (key instanceof Error) return respondOnly(errorResponse(key));
  const body = await parseJsonBody(context.request, apiItemBodySchema);
  if (body instanceof Error) return respondOnly(errorResponse(body));

  const outcome = withinApiBudget(
    context.dependencies,
    caller.member.id,
    () => putKeyedItem(context.dependencies, caller.member.id, key, { colour: body.colour, rawText: body.text }, caller.token.name),
    (keyed) => keyed.deliveries,
  );
  if (outcome instanceof Error) return respondOnly(errorResponse(outcome));
  return { response: jsonResponse({ waitingOn: outcome.waitingOn, isDismissed: outcome.waitingOn === null }), deliveries: outcome.deliveries };
};

/** DELETE /api/v1/items/:key clears your item under that key, if there is one. Repeating it is harmless. */
export const handleApiDeleteItem = async (context: HttpContext, rawKey: string): Promise<HttpOutcome> => {
  const caller = await apiCaller(context);
  if (caller instanceof Error) return respondOnly(errorResponse(caller));
  const key = itemKey(rawKey);
  if (key instanceof Error) return respondOnly(errorResponse(key));

  const deliveries = withinApiBudget(context.dependencies, caller.member.id, () => clearKeyedItem(context.dependencies, caller.member.id, key), sameDeliveries);
  if (deliveries instanceof Error) return respondOnly(errorResponse(deliveries));
  return { response: noContentResponse(), deliveries };
};

/** PUT /api/v1/context sets what you're working on, as ⌃⌥S does. */
export const handleApiPutContext = async (context: HttpContext): Promise<HttpOutcome> => {
  const caller = await apiCaller(context);
  if (caller instanceof Error) return respondOnly(errorResponse(caller));
  const body = await parseJsonBody(context.request, apiContextBodySchema);
  if (body instanceof Error) return respondOnly(errorResponse(body));

  const deliveries = withinApiBudget(context.dependencies, caller.member.id, () => setLightStatus(context.dependencies, caller.member.id, body.context ?? ""), sameDeliveries);
  if (deliveries instanceof Error) return respondOnly(errorResponse(deliveries));
  return { response: noContentResponse(), deliveries };
};

const apiCaller = async (context: HttpContext): Promise<ApiCaller | AndonError> => {
  const token = bearerToken(context.request);
  if (token === null) return new UnauthorisedError();
  return authenticateApiToken(context.dependencies, token);
};

/** Allowed keys need no escaping in a path, so the path segment is the key as sent. */
const itemKey = (rawKey: string): string | AndonError => {
  if (!ITEM_KEY_PATTERN.test(rawKey)) return new InvalidRequestError("Keys are 1 to 128 letters, digits, dots, dashes or underscores.");
  return rawKey;
};

const sameDeliveries = (deliveries: readonly Delivery[]): readonly Delivery[] => deliveries;
