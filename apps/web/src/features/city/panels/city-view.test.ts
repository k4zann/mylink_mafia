import { describe, expect, it } from "vitest";
import type { City, Person, Team } from "../api";
import {
  GOAL_HREF,
  NEWS_HREF,
  personHref,
  readPanel,
  teamHref,
} from "./address";
import { occasionMarkers, panelFocus, placeOf, teamLabels } from "./city-view";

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
    ["/city?quest=coffee", null],
    ["/city?view=ranking", null],
    [NEWS_HREF, { kind: "news" }],
    [GOAL_HREF, { kind: "goal" }],
    ["/city?person=5&panel=news", { kind: "person", id: 5 }],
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

describe("occasionMarkers", () => {
  it("marks the buildings of people who have a day to celebrate", () => {
    const people = [
      { id: 7, name: "Камила", team_id: 2, occasion: "birthday" },
      { id: 8, name: "Илья", team_id: 2, occasion: null },
      { id: 9, name: "Новичок", team_id: null, occasion: "birthday" },
    ] as Person[];
    expect(occasionMarkers(people)).toEqual([
      {
        key: "7",
        icon: "birthday",
        teamId: 2,
        label: "День рождения: Камила",
      },
    ]);
  });
});

describe("placeOf", () => {
  const at = (
    status: Person["status"],
    celebration = false,
    team_id: number | null = 1,
  ) =>
    placeOf({ id: 7, status, team_id } as Person, {
      celebration,
      viewer_id: 1,
    });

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

  it("keeps people without a team in the square", () => {
    expect(at("working", false, null)).toBe("square");
    expect(at("off_work", false, null)).toBeNull();
  });
});

describe("panelFocus", () => {
  it("looks at the team of a person who is not in the city", () => {
    const people = [
      { id: 7, team_id: 1, status: null },
      { id: 8, team_id: 1, status: "away" },
      { id: 9, team_id: null, status: null },
    ] as Person[];
    const city = { teams, people, celebration: false } as City;
    expect(panelFocus({ kind: "person", id: 7 }, city)).toEqual({
      kind: "team",
      teamId: 1,
    });
    expect(panelFocus({ kind: "person", id: 8 }, city)).toEqual({
      kind: "person",
      personId: 8,
    });
    expect(panelFocus({ kind: "person", id: 9 }, city)).toBeNull();
  });
});
