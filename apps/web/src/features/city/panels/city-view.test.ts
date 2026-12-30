import { describe, expect, it } from "vitest";
import type { City, Me, Person, Quest, Team } from "../api";
import { personHref, rankingHref, readPanel, teamHref } from "./address";
import {
  byGrowth,
  growthPlace,
  leaders,
  nextQuest,
  panelFocus,
  placeOf,
  placeText,
  questMarkers,
  signed,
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
  team(1, { place: 1, score: 98, growth: 3, ready_links: 50 }),
  team(2, { place: 4, score: 78, growth: 12, status: "yellow", overdue: 1 }),
  team(3, { place: 2, score: 83, growth: -1 }),
  team(4, { place: 3, score: 82, growth: 12 }),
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
    ["/city?view=ranking", { kind: "ranking", tab: "score" }],
    [rankingHref("growth"), { kind: "ranking", tab: "growth" }],
  ])("%s", (href, panel) => {
    expect(read(href)).toEqual(panel);
  });
});

describe("teamLabels", () => {
  it("gives the reason, and marks the viewer's team", () => {
    const labels = teamLabels(teams, 2, false);
    expect(labels[1].note).toBeUndefined();
    expect(labels[2]).toMatchObject({
      note: "1 просроченная задача",
      overline: "Ваша команда",
      own: true,
    });
  });

  it("offers ready links to the viewer's team only", () => {
    expect(teamLabels(teams, 1, false)[1].note).toBe("Забрать 50 линков");
  });

  it("shows places and scores while the ranking is open", () => {
    expect(teamLabels(teams, 2, true)[2]).toMatchObject({
      title: "4 Команда 2",
      note: "78",
    });
  });
});

describe("the ranking", () => {
  it("orders teams", () => {
    expect(leaders(teams).map((item) => item.score)).toEqual([98, 83, 82]);
    const grown = byGrowth(teams);
    expect(grown.map((item) => item.id)).toEqual([4, 2, 1, 3]);
    expect(grown.map((item) => growthPlace(item, teams))).toEqual([1, 1, 3, 4]);
  });

  it("says how far the next place is", () => {
    expect(placeText(teams[1], teams)).toBe("4 место, до 3-го ещё 4 балла");
    expect(placeText(teams[0], teams)).toBe("1 место, впереди никого");
  });

  it("signs changes", () => {
    expect([12, 0, -1].map(signed)).toEqual(["+12", "0", "−1"]);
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
