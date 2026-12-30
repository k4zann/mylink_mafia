import { describe, expect, it } from "vitest";
import {
  AISLE,
  cellAt,
  cellCenter,
  GRID,
  officeAt,
  PLACE_CELLS,
  type Point,
  SHARED_SPOTS,
  TEAM_CELLS,
  teamSpot,
} from "./layout";
import { findWalk, walkDuration, walkLength } from "./walk";

const desk = teamSpot("myteam", "desk", 1);
const cafe = SHARED_SPOTS.cafe[0];

/** Points every few centimetres along a walk. */
const steps = (path: Point[]) =>
  path.slice(1).flatMap((to, index) =>
    Array.from({ length: 50 }, (_, step) => {
      const share = step / 50;
      const from = path[index];
      return {
        x: from.x + (to.x - from.x) * share,
        z: from.z + (to.z - from.z) * share,
      };
    }),
  );

describe("findWalk", () => {
  it("starts and ends where asked", () => {
    const path = findWalk(desk, cafe);
    expect(path[0]).toMatchObject({ x: desk.x, z: desk.z });
    expect(path.at(-1)).toMatchObject({ x: cafe.x, z: cafe.z });
  });

  it("crosses no block on the way between two places", () => {
    const targets = [
      ...Object.values(SHARED_SPOTS).map((spots) => spots[0]),
      ...Object.keys(TEAM_CELLS).map((team) => teamSpot(team, "meeting", 0)),
    ];
    for (const from of targets)
      for (const to of targets) {
        const own = [cellAt(from)?.join(), cellAt(to)?.join()];
        for (const point of steps(findWalk(from, to))) {
          const cell = cellAt(point);
          if (cell) expect(own).toContain(cell.join());
        }
      }
  });

  it("leaves an office through its door, along the aisle", () => {
    const path = findWalk(desk, cafe);
    const center = cellCenter(TEAM_CELLS.myteam);
    const outside = steps(path).find((point) => officeAt(point) === null);
    expect(outside?.x).toBeGreaterThan(center.x);
  });

  it("goes between the garden and the room through the door", () => {
    const center = cellCenter(TEAM_CELLS.myteam);
    const garden = { x: center.x + 4.85, z: center.z - 0.8 };
    const path = steps(findWalk(garden, teamSpot("myteam", "meeting", 0)));
    const entered = path.find((point) => officeAt(point) !== null);
    expect(entered?.z).toBeCloseTo(center.z + AISLE);
  });

  it("stays inside when the person only changes seats", () => {
    const path = findWalk(desk, teamSpot("myteam", "meeting", 1));
    for (const point of steps(path)) expect(officeAt(point)).toBe("myteam");
  });

  it("goes on from the road when the plan changes on the way", () => {
    const onRoad = { x: cellCenter([1, 1]).x + 7, z: cellCenter([1, 1]).z };
    expect(cellAt(onRoad)).toBeNull();
    const path = findWalk(onRoad, cafe);
    expect(path[0]).toMatchObject(onRoad);
    expect(walkLength(path)).toBeLessThan(40);
  });
});

it("takes no longer than six seconds across the whole city", () => {
  const far = findWalk(
    cellCenter([0, 0]),
    cellCenter(PLACE_CELLS.lake[0] ?? [GRID - 1, GRID - 1]),
  );
  expect(walkDuration(walkLength(far))).toBe(6);
  expect(walkDuration(3.4)).toBeCloseTo(1);
});
