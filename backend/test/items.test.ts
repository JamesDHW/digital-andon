import { assert, describe, expect, it } from "vitest";

import { greetMember } from "../src/application/greetMember.js";
import { handleClientMessage } from "../src/application/handleClientMessage.js";
import { readItemHistory } from "../src/application/history/readItemHistory.js";
import { joinMember } from "../src/application/joins/joinCommands.js";
import type { MemberId } from "../src/domain/memberId.js";
import { NotFoundError } from "../src/errors/andonError.js";
import type { ClientMessage } from "../src/protocol/clientMessage.js";
import { addMember, createTestTeam, expectSuccess, type TestTeam } from "./support/testTeam.js";
import { MINUTE_MS } from "./support/testTeam.constants.js";

const createTeam = () => {
  const team = createTestTeam();
  const priya = addMember(team, "priya");
  const tom = addMember(team, "tom");
  return { team, priya, tom };
};

const send = (team: TestTeam, memberId: MemberId, message: ClientMessage) => expectSuccess(handleClientMessage(team.dependencies, memberId, message));

const greet = (team: TestTeam, memberId: MemberId) => {
  const hello = expectSuccess(greetMember(team.dependencies, memberId));
  if (hello.type !== "hello") return assert.fail("Expected a hello.");
  return hello;
};

const lightOf = (team: TestTeam, memberId: MemberId) => greet(team, memberId).lights.find((light) => light.memberId === memberId);

const itemsOf = (team: TestTeam, memberId: MemberId) => greet(team, memberId).items.filter((waiting) => waiting.memberId === memberId);

const allEvents = (team: TestTeam) => expectSuccess(team.dependencies.events.list({ afterId: 0, limit: 100, from: null, to: null, memberIds: null }));

describe("items", () => {
  it("raise what everyone sees to the highest item, keeping the light you set, and log it as an item change", () => {
    const { team, priya } = createTeam();
    const deliveries = send(team, priya.id, { type: "addItem", colour: "red", text: "  Waiting on prod access " });

    expect(deliveries).toMatchObject([
      { message: { type: "light", light: { memberId: priya.id, colour: "red", ownColour: "green" } } },
      { message: { type: "items", memberId: priya.id, items: [{ colour: "red", text: "Waiting on prod access", key: null, source: "app" }] } },
    ]);
    expect(allEvents(team)).toMatchObject([{ kind: "pull", colour: "red", source: "item" }]);
  });

  it("list most blocking first, then oldest", () => {
    const { team, priya } = createTeam();
    send(team, priya.id, { type: "addItem", colour: "amber", text: "Review on #12" });
    team.clock.advance(MINUTE_MS);
    send(team, priya.id, { type: "addItem", colour: "red", text: "Staging is down" });
    team.clock.advance(MINUTE_MS);
    send(team, priya.id, { type: "addItem", colour: "amber", text: "Review on #13" });

    expect(itemsOf(team, priya.id).map((waiting) => waiting.text)).toEqual(["Staging is down", "Review on #12", "Review on #13"]);
  });

  it("go back to the light you set when dismissed", () => {
    const { team, priya } = createTeam();
    send(team, priya.id, { type: "pull", colour: "amber", status: "Slow CI" });
    send(team, priya.id, { type: "addItem", colour: "red", text: "Staging is down" });
    const itemId = itemsOf(team, priya.id).at(0)?.id ?? 0;

    send(team, priya.id, { type: "dismissItem", id: itemId });
    expect(lightOf(team, priya.id)).toMatchObject({ colour: "amber", ownColour: "amber", status: "Slow CI" });
    expect(itemsOf(team, priya.id)).toEqual([]);
  });

  it("hold the colour when you step your own light down, logging nothing anyone could see change", () => {
    const { team, priya } = createTeam();
    send(team, priya.id, { type: "addItem", colour: "red", text: "Staging is down" });
    send(team, priya.id, { type: "pull", colour: "amber" });
    const eventCount = allEvents(team).length;

    const deliveries = send(team, priya.id, { type: "pull", colour: "green" });
    expect(deliveries).toMatchObject([{ message: { type: "light", light: { colour: "red", ownColour: "green" } } }]);
    expect(allEvents(team)).toHaveLength(eventCount);
  });

  it("never switch you on: off stays off, and you come back raised", () => {
    const { team, priya } = createTeam();
    send(team, priya.id, { type: "addItem", colour: "amber", text: "Review on #12" });
    send(team, priya.id, { type: "pull", colour: "off" });
    expect(lightOf(team, priya.id)).toMatchObject({ colour: "off", ownColour: "off" });

    send(team, priya.id, { type: "addItem", colour: "red", text: "Staging is down" });
    expect(lightOf(team, priya.id)).toMatchObject({ colour: "off" });

    send(team, priya.id, { type: "pull", colour: "green" });
    expect(lightOf(team, priya.id)).toMatchObject({ colour: "red", ownColour: "green" });
  });

  it("can be edited, and all dismissed at once before going green", () => {
    const { team, priya } = createTeam();
    send(team, priya.id, { type: "addItem", colour: "amber", text: "Review on #12" });
    send(team, priya.id, { type: "addItem", colour: "amber", text: "Review on #13" });
    const itemId = itemsOf(team, priya.id).at(0)?.id ?? 0;

    send(team, priya.id, { type: "updateItem", id: itemId, colour: "red", text: "Review on #12, release tomorrow" });
    expect(itemsOf(team, priya.id).at(0)).toMatchObject({ id: itemId, colour: "red", text: "Review on #12, release tomorrow" });
    expect(send(team, priya.id, { type: "updateItem", id: itemId, colour: "red" })).toEqual([]);

    send(team, priya.id, { type: "dismissItems" });
    send(team, priya.id, { type: "pull", colour: "green" });
    expect(lightOf(team, priya.id)).toMatchObject({ colour: "green", ownColour: "green" });
    expect(send(team, priya.id, { type: "dismissItems" })).toEqual([]);
  });

  it("belong to their owner: nobody else can edit or dismiss them", () => {
    const { team, priya, tom } = createTeam();
    send(team, priya.id, { type: "addItem", colour: "amber", text: "Review on #12" });
    const itemId = itemsOf(team, priya.id).at(0)?.id ?? 0;

    expect(handleClientMessage(team.dependencies, tom.id, { type: "dismissItem", id: itemId })).toBeInstanceOf(NotFoundError);
    expect(handleClientMessage(team.dependencies, priya.id, { type: "addItem", colour: "amber", text: "   " })).toMatchObject({ code: "invalid-request" });
  });

  it("don't change the light a helper goes back to after leaving", () => {
    const { team, priya, tom } = createTeam();
    send(team, tom.id, { type: "addItem", colour: "red", text: "Staging is down" });
    expectSuccess(joinMember(team.dependencies, tom.id, priya.id));
    send(team, tom.id, { type: "leave" });

    expect(lightOf(team, tom.id)).toMatchObject({ colour: "red", ownColour: "green" });
  });

  it("are charted from when they were opened to when they were dismissed", () => {
    const { team, priya } = createTeam();
    const opened = team.clock.now();
    send(team, priya.id, { type: "addItem", colour: "amber", text: "Review on #12" });
    team.clock.advance(10 * MINUTE_MS);
    send(team, priya.id, { type: "dismissItems" });

    const history = expectSuccess(readItemHistory(team.dependencies, { from: opened, to: opened + 60 * MINUTE_MS, memberIds: [priya.id] }));
    expect(history.items).toMatchObject([{ text: "Review on #12", createdAt: opened, dismissedAt: opened + 10 * MINUTE_MS }]);
    const later = expectSuccess(readItemHistory(team.dependencies, { from: opened + 20 * MINUTE_MS, to: opened + 60 * MINUTE_MS, memberIds: [priya.id] }));
    expect(later.items).toEqual([]);
  });
});
