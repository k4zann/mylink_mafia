import { describe, expect, it } from "vitest";
import type { Person, WorkStatus } from "../api";
import { SHARED_SPOTS } from "./layout";
import { placePeople } from "./placement";

const person = (id: number, status: WorkStatus | null, team = 1): Person => ({
  id,
  name: `Person ${id}`,
  position: "",
  team_id: team,
  is_lead: false,
  status,
  level: 1,
  award_count: 0,
  last_award: null,
  appearance: { hair: "short", hair_color: "#000000", skin: "#ffffff" },
  look: { outfit: "tshirt", accessory: "none", color: "blue" },
});

const base = {
  teamKeys: new Map([
    [1, "myteam"],
    [2, "hr"],
  ]),
  visits: undefined,
  celebration: false,
  viewerId: 1,
};

const everyStatus: (WorkStatus | null)[] = [
  "working",
  "meeting",
  "on_break",
  "away",
  "remote",
  "vacation",
  "off_work",
  null,
];

describe("placePeople", () => {
  it("puts people where their status says", () => {
    const people = everyStatus.map((status, index) =>
      person(index + 2, status),
    );
    const places = placePeople({ ...base, people });
    expect(people.map(({ id }) => places.get(id)?.place)).toEqual([
      "desk",
      "meeting",
      "cafe",
      "park",
      "homes",
      "lake",
      undefined,
      undefined,
    ]);
  });

  it("shows the viewer to themselves even with a hidden status", () => {
    const places = placePeople({ ...base, people: [person(1, null)] });
    expect(places.has(1)).toBe(true);
  });

  it("lets a visit win over the status, and a celebration over both", () => {
    const people = [person(1, "working"), person(2, "vacation")];
    const visits = { 1: "cafe" as const };
    expect(placePeople({ ...base, people, visits }).get(1)?.place).toBe("cafe");
    const party = placePeople({ ...base, people, visits, celebration: true });
    expect(party.get(1)?.place).toBe("celebration");
    expect(party.get(2)?.place).toBe("lake");
  });

  it("gives everybody a different seat", () => {
    const people = Array.from({ length: 20 }, (_, id) =>
      person(id, "on_break"),
    );
    const places = [...placePeople({ ...base, people }).values()];
    expect(new Set(places.map(({ x, z }) => `${x} ${z}`)).size).toBe(20);
  });

  it("keeps seats when others come and go", () => {
    const three = [2, 3, 4].map((id) => person(id, "on_break"));
    const before = placePeople({ ...base, people: three });
    const after = placePeople({
      ...base,
      people: [person(1, "on_break"), three[1], three[2]],
      previous: before,
    });
    expect(after.get(3)?.key).toBe(before.get(3)?.key);
    expect(after.get(4)?.key).toBe(before.get(4)?.key);
    expect(after.get(1)?.key).toBe(before.get(2)?.key);
  });
});

it("has room in the square for the whole company", () => {
  expect(SHARED_SPOTS.celebration.length).toBeGreaterThanOrEqual(34);
});
