import { describe, expect, it } from "vitest";
import { z } from "zod";

import { API_WRITES_PER_WINDOW } from "../src/application/api/api.constants.js";
import { handleClientMessage } from "../src/application/handleClientMessage.js";
import { routeRequest } from "../src/http/routeRequest.js";
import { addMember, createTestTeam, expectSuccess, type TestTeam } from "./support/testTeam.js";
import { MINUTE_MS, TEST_ORIGIN } from "./support/testTeam.constants.js";

const deviceResponseSchema = z.object({ deviceToken: z.string() });
const createdTokenSchema = z.object({ id: z.number(), token: z.string() });
const tokenListSchema = z.object({ tokens: z.array(z.object({ id: z.number(), name: z.string() })) });
const keyedItemSchema = z.object({ waitingOn: z.object({ id: z.number(), text: z.string(), source: z.string() }).nullable(), isDismissed: z.boolean() });

const send = async (team: TestTeam, method: string, path: string, options: { readonly token?: string; readonly body?: unknown } = {}) => {
  const headers = new Headers({ "content-type": "application/json" });
  if (options.token !== undefined) {
    headers.set("authorization", `Bearer ${options.token}`);
  }
  const request = new Request(`${TEST_ORIGIN}${path}`, { method, headers, body: options.body === undefined ? null : JSON.stringify(options.body) });
  return routeRequest({ request, url: new URL(request.url), dependencies: team.dependencies, isDevelopmentMode: false });
};

const signInAs = async (team: TestTeam, email: string): Promise<string> => {
  await send(team, "POST", "/auth/code/request", { body: { email } });
  const code = /^\d{6}$/m.exec(team.mailer.sentEmails().at(-1)?.text ?? "")?.[0] ?? "";
  const outcome = await send(team, "POST", "/auth/code/verify", { body: { email, code, deviceName: "Test Mac" } });
  return deviceResponseSchema.parse(await outcome.response.json()).deviceToken;
};

const createTeamWithToken = async () => {
  const team = createTestTeam();
  const priya = addMember(team, "priya");
  const deviceToken = await signInAs(team, "priya@example.com");
  const created = await send(team, "POST", "/me/tokens", { token: deviceToken, body: { name: "GitHub sync" } });
  expect(created.response.status).toBe(201);
  const { id, token } = createdTokenSchema.parse(await created.response.json());
  return { team, priya, deviceToken, apiToken: token, tokenId: id };
};

const putItem = async (team: TestTeam, token: string, key: string, text = "In review: #42") =>
  send(team, "PUT", `/api/v1/items/${key}`, { token, body: { colour: "amber", text } });

describe("personal API tokens", () => {
  it("are shown once, start with andon_ and are listed without the token", async () => {
    const { team, deviceToken, apiToken } = await createTeamWithToken();
    expect(apiToken.startsWith("andon_")).toBe(true);

    const listed: unknown = await (await send(team, "GET", "/me/tokens", { token: deviceToken })).response.json();
    expect(tokenListSchema.parse(listed).tokens.map((token) => token.name)).toEqual(["GitHub sync"]);
    expect(JSON.stringify(listed)).not.toContain(apiToken);
  });

  it("add an item under a key, and repeating the request changes nothing and tells nobody", async () => {
    const { team, apiToken } = await createTeamWithToken();
    const first = await putItem(team, apiToken, "pr-andon-42");
    expect(keyedItemSchema.parse(await first.response.json())).toMatchObject({ waitingOn: { text: "In review: #42", source: "GitHub sync" }, isDismissed: false });
    expect(first.deliveries).toMatchObject([{ message: { type: "light", light: { colour: "amber", ownColour: "green" } } }, { message: { type: "items" } }]);

    expect((await putItem(team, apiToken, "pr-andon-42")).deliveries).toEqual([]);
    expect((await send(team, "DELETE", "/api/v1/items/pr-andon-42", { token: apiToken })).response.status).toBe(204);
    expect((await send(team, "DELETE", "/api/v1/items/pr-andon-42", { token: apiToken })).deliveries).toEqual([]);
  });

  it("can't bring back an item you dismissed until the automation clears its key", async () => {
    const { team, priya, apiToken } = await createTeamWithToken();
    const added = keyedItemSchema.parse(await (await putItem(team, apiToken, "pr-andon-42")).response.json());
    expectSuccess(handleClientMessage(team.dependencies, priya.id, { type: "dismissItem", id: added.waitingOn?.id ?? 0 }));

    const again = await putItem(team, apiToken, "pr-andon-42");
    expect(keyedItemSchema.parse(await again.response.json())).toEqual({ waitingOn: null, isDismissed: true });
    expect(again.deliveries).toEqual([]);

    await send(team, "DELETE", "/api/v1/items/pr-andon-42", { token: apiToken });
    const reopened = keyedItemSchema.parse(await (await putItem(team, apiToken, "pr-andon-42")).response.json());
    expect(reopened.isDismissed).toBe(false);
  });

  it("set your context and list your items", async () => {
    const { team, apiToken } = await createTeamWithToken();
    await putItem(team, apiToken, "pr-andon-42");
    const context = await send(team, "PUT", "/api/v1/context", { token: apiToken, body: { context: "Pairing on the migration" } });
    expect(context.deliveries).toMatchObject([{ message: { light: { status: "Pairing on the migration" } } }]);

    const listed = await send(team, "GET", "/api/v1/items", { token: apiToken });
    expect(await listed.response.json()).toMatchObject({ items: [{ key: "pr-andon-42" }] });
  });

  it("are kept apart from device tokens, refuse bad keys and stop working when revoked", async () => {
    const { team, deviceToken, apiToken, tokenId } = await createTeamWithToken();
    expect((await send(team, "GET", "/api/v1/items", { token: deviceToken })).response.status).toBe(401);
    expect((await send(team, "GET", "/me", { token: apiToken })).response.status).toBe(401);
    expect((await putItem(team, apiToken, "not%20a%20key")).response.status).toBe(400);

    expect((await send(team, "DELETE", `/me/tokens/${tokenId}`, { token: deviceToken })).response.status).toBe(204);
    expect((await send(team, "GET", "/api/v1/items", { token: apiToken })).response.status).toBe(401);
  });

  it("allow a limited number of changes an hour, counting only requests that change something", async () => {
    const { team, priya, apiToken } = await createTeamWithToken();
    expectSuccess(team.dependencies.apiUsage.save(priya.id, { windowStart: team.clock.now(), writes: API_WRITES_PER_WINDOW - 2 }));
    expect((await putItem(team, apiToken, "pr-andon-42", "First")).response.status).toBe(200);
    expect((await putItem(team, apiToken, "pr-andon-42", "First")).response.status).toBe(200);
    expect((await putItem(team, apiToken, "pr-andon-42", "Last")).response.status).toBe(200);

    const refused = await putItem(team, apiToken, "pr-andon-42", "One too many");
    expect(refused.response.status).toBe(429);
    expect(refused.response.headers.get("retry-after")).toBe("60");

    team.clock.advance(60 * MINUTE_MS);
    expect((await putItem(team, apiToken, "pr-andon-42", "Next hour")).response.status).toBe(200);
  });
});
