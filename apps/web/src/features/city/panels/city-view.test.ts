import { describe, expect, it } from "vitest";
import type { City, Me, Person, Quest, Team } from "../api";
import { personHref, readPanel, teamHref } from "./address";
import {
  nextQuest,
  panelFocus,
  placeOf,
  questMarkers,
  teamLabels,
} from "./city-view";

const team = (id: number, values: Partial<Team>) =>
  ({
    id,
    key: `team${id}`,
    name: `Команда ${id}`,
    status: "green",
    late: 0,
    overdue: 0,
    ready_links: 0,
    ...values,
  }) as Team;

const teams = [
  team(1, { ready_links: 50 }),
  team(2, { status: "yellow", overdue: 1 }),
];

const quest = (key: Quest["key"], place: Quest["place"], answer?: number) =>
  ({ key, place, title: key, answer: answer ?? null }) as Quest;

const read = (href: string) =>
  readPanel(new URL(href, "http://x").searchParams);

describe("the address", () => {
  it.each([
    ["/city", null],
    ["/city?team=mydocs", { kind: "team", key: "mydocs", tab: "now" }],
    [
      "/city?team=mydocs&tab=wrong",
      { kind: "team", key: "mydocs", tab: "now" },
    ],
    [teamHref("mydocs", "shop"), { kind: "team", key: "mydocs", tab: "shop" }],
    [personHref(7), { kind: "person", id: 7 }],
    ["/city?person=abc", null],
    ["/city?place=cafe", { kind: "place", place: "cafe" }],
    ["/city?place=moon", null],
    ["/city?quest=coffee", { kind: "quest", quest: "coffee" }],
    ["/city?view=ranking", null],
  ])("%s", (href, panel) => {
    expect(read(href)).toEqual(panel);
  });
});

describe("teamLabels", () => {
  it("gives the reason, and marks the viewer's team", () => {
    const labels = teamLabels(teams, 2);
    expect(labels[1].note).toBeUndefined();
    expect(labels[2]).toMatchObject({
      note: "1 просроченная задача",
      overline: "Ваша команда",
      own: true,
    });
  });

  it("offers ready links to the viewer's team only", () => {
    expect(teamLabels(teams, 1)[1].note).toBe("Забрать 50 линков");
  });
});

describe("quests", () => {
  const quests = [
    quest("coffee", "cafe"),
    quest("question", "square", 1),
    quest("role", "team"),
  ];

  it("marks only unanswered ones", () => {
    expect(questMarkers(quests).map((marker) => marker.key)).toEqual([
      "coffee",
      "role",
    ]);
  });

  it("continues with the next unanswered one", () => {
    expect(nextQuest(quests, "question")?.key).toBe("role");
    expect(nextQuest([quest("coffee", "cafe", 0)], "coffee")).toBeUndefined();
  });

  it("looks at the viewer's building for a role quest", () => {
    const city = { teams, people: [] as Person[] } as unknown as City;
    const me = { quests, person: { team_id: 2 } } as Me;
    expect(panelFocus({ kind: "quest", quest: "role" }, city, me)).toEqual({
      kind: "team",
      teamId: 2,
    });
  });
});

describe("placeOf", () => {
  const at = (status: Person["status"], celebration = false) =>
    placeOf({ id: 7, status } as Person, { celebration, viewer_id: 1 });

  it("follows the status, and hides people who are not to be seen", () => {
    expect(at("on_break")).toBe("cafe");
    expect([at("off_work"), at(null), at(null, true)]).toEqual([
      null,
      null,
      null,
    ]);
  });

  it("brings people who are at work to the square during a celebration", () => {
    expect(at("working", true)).toBe("square");
    expect(at("remote", true)).toBe("homes");
  });
});

describe("panelFocus", () => {
  it("looks at the team of a person who is not in the city", () => {
    const people = [
      { id: 7, team_id: 1, status: null },
      { id: 8, team_id: 1, status: "away" },
    ] as Person[];
    const city = { teams, people, celebration: false } as City;
    expect(panelFocus({ kind: "person", id: 7 }, city, null)).toEqual({
      kind: "team",
      teamId: 1,
    });
    expect(panelFocus({ kind: "person", id: 8 }, city, null)).toEqual({
      kind: "person",
      personId: 8,
    });
  });
});
