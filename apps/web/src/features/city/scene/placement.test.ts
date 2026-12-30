import { describe, expect, it } from "vitest";
import type { Person, WorkStatus } from "../api";
import { cellAt, officeAt, type Point } from "./layout";
import { placePeople } from "./placement";

const person = (
  id: number,
  status: WorkStatus | null,
  team: number | null = 1,
): Person => ({
  id,
  name: `Person ${id}`,
  position: "",
  team_id: team,
  is_lead: false,
  status,
  level: 1,
  award_count: 0,
  last_award: null,
  occasion: null,
  appearance: {
    hair: "short",
    hair_color: "#000000",
    skin: "#ffffff",
    face: "smile",
    scarf_color: "#ffffff",
  },
  look: {
    outfit: "tshirt",
    accessories: [],
    color: "#5b8fc7",
    pants: "#3b4654",
  },
});

const base = {
  teamKeys: new Map([
    [1, "myteam"],
    [2, "hr"],
  ]),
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

  it("lets a celebration win over the status, but not over a vacation", () => {
    const people = [person(1, "working"), person(2, "vacation")];
    const party = placePeople({ ...base, people, celebration: true });
    expect(party.get(1)?.place).toBe("celebration");
    expect(party.get(2)?.place).toBe("lake");
  });

  it("keeps people without a team in the square until they get one", () => {
    const people = everyStatus.map((status, index) =>
      person(index + 2, status, null),
    );
    const before = placePeople({ ...base, people });
    expect(people.map(({ id }) => before.get(id)?.place)).toEqual([
      "square",
      "square",
      "square",
      "square",
      "square",
      "lake",
      undefined,
      undefined,
    ]);
    const joined = people.map((one) => ({ ...one, team_id: 1 }));
    const after = placePeople({ ...base, people: joined, previous: before });
    expect(after.get(2)?.place).toBe("desk");
    expect(after.get(5)?.place).toBe("park");
  });

  it("keeps the members' seats when somebody with a lower id joins", () => {
    const waiting = person(3, "working", null);
    const members = [person(4, "working"), person(5, "working")];
    const before = placePeople({ ...base, people: [waiting, ...members] });
    const after = placePeople({
      ...base,
      people: [{ ...waiting, team_id: 1 }, ...members],
      previous: before,
    });
    for (const { id } of members)
      expect(after.get(id)?.key).toBe(before.get(id)?.key);
    expect(after.get(3)?.key).toBe("myteam desk 2");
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

const apart = (spots: Point[]) => {
  let closest = Number.POSITIVE_INFINITY;
  spots.forEach((a, index) => {
    for (const b of spots.slice(index + 1))
      closest = Math.min(closest, Math.hypot(a.x - b.x, a.z - b.z));
  });
  return closest;
};

it("gives twelve waiting people places of their own", () => {
  const people = Array.from({ length: 12 }, (_, id) =>
    person(id, "away", null),
  );
  const spots = [...placePeople({ ...base, people }).values()];
  expect(apart(spots)).toBeGreaterThan(1.2);
});

describe("a crowd", () => {
  const sixty = Array.from({ length: 60 }, (_, index) => index + 1);

  it.each(["on_break", "away", "remote", "vacation"] as const)(
    "of sixty people with the status %s has room for everybody",
    (status) => {
      const people = sixty.map((id) => person(id, status));
      const spots = [...placePeople({ ...base, people }).values()];
      expect(spots).toHaveLength(60);
      expect(apart(spots)).toBeGreaterThan(0.7);
      for (const spot of spots) expect(cellAt(spot)).not.toBeNull();
    },
  );

  it("of sixty people fits around the monument", () => {
    const people = sixty.map((id) => person(id, "working"));
    const places = placePeople({ ...base, people, celebration: true });
    expect(apart([...places.values()])).toBeGreaterThan(0.7);
  });

  it("of twelve members fits in an office, whoever of them has a meeting", () => {
    const twelve = sixty.slice(0, 12);
    const seats = (status: WorkStatus) => {
      const people = twelve.map((id) => person(id, status));
      return placePeople({ ...base, people });
    };
    const desks = seats("working");
    const meeting = seats("meeting");
    for (const id of twelve)
      for (const other of twelve) {
        if (id === other) continue;
        for (const [a, b] of [
          [desks, desks],
          [desks, meeting],
          [meeting, meeting],
        ])
          expect(
            apart([a.get(id), b.get(other)].filter((spot) => !!spot)),
          ).toBeGreaterThan(0.75);
      }
    for (const spot of [...desks.values(), ...meeting.values()])
      expect(officeAt(spot)).toBe("myteam");
  });

  it("does not move anybody when somebody joins", () => {
    for (const status of everyStatus.slice(0, 6)) {
      const people = sixty.slice(0, 9).map((id) => person(id, status));
      const before = placePeople({ ...base, people });
      const joined = [person(99, status), ...people];
      // Without `previous`, as after loading the page again.
      const after = placePeople({ ...base, people: joined });
      for (const { id } of people)
        expect(after.get(id)).toEqual(before.get(id));
      expect(after.size).toBe(10);
    }
  });
});
