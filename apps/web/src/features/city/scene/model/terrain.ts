import { CatmullRomCurve3, Vector3 } from "three";
import {
  CELL,
  cellCenter,
  GRID,
  ISLAND,
  PLACE_CELLS,
  PLOT,
  PLOT_HEIGHT,
  PLOT_RADIUS,
  type Point,
  TEAM_CELLS,
} from "../layout";
import { ROADS } from "../walk";
import { roundedRect, sweepGeometry, transformOutline } from "./geometry";
import { bench, lamp, pine, planter, roundTree } from "./nature";
import { CLAY, ROAD, ROAD_LINE, TERRAIN, TERRAIN_STEP } from "./palette";
import { seededRandom } from "./random";
import { Shapes } from "./shapes";

const SEA = -1.5;
export const ROAD_TOP = 0.03;
const ROAD_WIDTH = CELL - PLOT * 2;
const ROADS_HALF = (GRID * CELL) / 2 + ROAD_WIDTH / 2;

const plotOutline = roundedRect(PLOT * 2, PLOT * 2, PLOT_RADIUS, 8);

/** From places on the screen (right, down and height) to places in the city. */
const fromScreen = (right: number, down: number, height: number) =>
  new Vector3((right + down) / Math.SQRT2, height, (down - right) / Math.SQRT2);

/** The raised road around the city: high behind it and low in front. */
export const highwayCurve = new CatmullRomCurve3(
  [
    fromScreen(0, -51, 6.6),
    fromScreen(24, -39, 6.4),
    fromScreen(45, -20, 5.4),
    fromScreen(60, 1, 3.6),
    fromScreen(50, 22, 1.8),
    fromScreen(28, 41, 0.5),
    fromScreen(0, 57, -0.4),
    fromScreen(-28, 41, 0.5),
    fromScreen(-50, 22, 1.8),
    fromScreen(-60, 1, 3.6),
    fromScreen(-45, -20, 5.4),
    fromScreen(-24, -39, 6.4),
  ],
  true,
);

const HIGHWAY_WIDTH = 3.6;
const highwayPath = highwayCurve.getSpacedPoints(260).slice(0, -1);

const rectangle = (
  left: number,
  right: number,
  bottom: number,
  top: number,
): [number, number][] => [
  [left, bottom],
  [right, bottom],
  [right, top],
  [left, top],
];

function highway(s: Shapes) {
  const half = HIGHWAY_WIDTH / 2;
  const strip = (
    left: number,
    right: number,
    bottom: number,
    top: number,
    color: string,
  ) =>
    s.add(
      sweepGeometry(highwayPath, rectangle(left, right, bottom, top), true),
      [0, 0, 0],
      color,
    );
  strip(-half - 0.25, half + 0.25, -0.6, 0, CLAY.shade);
  strip(-half, half, -0.1, 0.02, ROAD);
  strip(-half - 0.28, -half, -0.1, 0.3, CLAY.light);
  strip(half, half + 0.28, -0.1, 0.3, CLAY.light);
  strip(-0.05, 0.05, 0, 0.035, ROAD_LINE);

  for (let index = 0; index < highwayPath.length; index += 13) {
    const { x, y, z } = highwayPath[index];
    const height = y - 0.5 - SEA;
    if (height < 1.6) continue;
    s.cylinder(0.72, height, [x, SEA, z], CLAY.shade, { steps: 16, bevel: 0 });
    s.cylinder(1.05, 0.35, [x, y - 0.9, z], CLAY.shade, { steps: 16 });
  }
}

const nearHighway = ({ x, z }: Point) =>
  highwayPath.some((point) => Math.hypot(point.x - x, point.z - z) < 3.4);

function roadMarks(s: Shapes) {
  const mark = (x: number, z: number, width: number, depth: number) =>
    s.box([width, 0.012, depth], [x, ROAD_TOP + 0.004, z], ROAD_LINE);

  for (const road of ROADS) {
    const outer = Math.abs(road) === ROADS[GRID];
    for (let cell = 0; cell < GRID; cell++) {
      const middle = (cell - (GRID - 1) / 2) * CELL;
      const length = outer ? 8.4 : 6.6;
      mark(road, middle, 0.09, length);
      mark(middle, road, length, 0.09);
      if (outer) continue;
      // Zebras, in line with the corners where people cross.
      for (const side of [-1, 1]) {
        for (let stripe = 0; stripe < 5; stripe++) {
          const across = road + (stripe - 2) * 0.56;
          const along = middle + side * 4.45;
          mark(across, along, 0.3, 1.15);
          mark(along, across, 1.15, 0.3);
        }
      }
    }
  }
}

const teamCells = Object.values(TEAM_CELLS);

/** Lamps by the block they stand in, for the pools of light at night. */
export const LAMPS: Point[] = [
  ...teamCells.flatMap((cell) => {
    const { x, z } = cellCenter(cell);
    return [
      { x: x - 3.6, z: z + 4.85 },
      { x: x + 1.2, z: z + 4.85 },
      { x: x + 4.5, z: z - 4.3 },
    ];
  }),
  ...Object.values(PLACE_CELLS)
    .flat()
    .flatMap((cell) => {
      const { x, z } = cellCenter(cell);
      return [
        { x: x - 4.75, z: z + 3.2 },
        { x: x + 3.2, z: z + 4.75 },
        { x: x + 4.85, z: z + 1.0 },
        { x: x - 3.2, z: z - 4.75 },
      ];
    }),
];

function greenEdge(s: Shapes) {
  const random = seededRandom(11);
  for (const side of [0, 1, 2, 3]) {
    s.at([0, 0, 0], (side * Math.PI) / 2, () => {
      for (let index = 0; index < 13; index++) {
        const along = (index - 6) * 4.1 + (random() - 0.5) * 2;
        const out = ISLAND - 1.75 + (random() - 0.5) * 0.7;
        const size = 0.6 + random() * 0.45;
        if (random() < 0.68) pine(s, [along, 0, out], size);
        else roundTree(s, [along, 0, out], size);
      }
      bench(s, [-9.5, 0, ISLAND - 1.6], Math.PI);
      bench(s, [13, 0, ISLAND - 1.6], Math.PI);
    });
  }
}

function countryside(s: Shapes) {
  s.box([420, 0.2, 420], [0, SEA - 0.9, 0], TERRAIN);
  const island = roundedRect(ISLAND * 2, ISLAND * 2, 11, 12);
  s.plate(
    transformOutline(island, { grow: 26 }),
    0.35,
    [0, SEA - 0.8, 0],
    TERRAIN,
    { bevel: 0.3 },
  );
  s.plate(
    transformOutline(island, { grow: 9 }),
    0.45,
    [0, SEA - 0.45, 0],
    TERRAIN_STEP,
    { bevel: 0.3 },
  );
  const random = seededRandom(5);
  let left = 210;
  while (left > 0) {
    const angle = random() * Math.PI * 2;
    const reach = 40 + random() ** 1.5 * 115;
    const spot = { x: Math.cos(angle) * reach, z: Math.sin(angle) * reach };
    const edge = Math.max(Math.abs(spot.x), Math.abs(spot.z));
    if (edge < ISLAND + 2.5 || nearHighway(spot)) continue;
    left--;
    const ground = edge < ISLAND + 9 ? SEA : SEA - 0.5;
    pine(s, [spot.x, ground, spot.z], 0.9 + random() * 1.1);
  }
}

/** Everything that never changes: the island, its roads, trees and lamps. */
export function terrainGeometry() {
  const s = new Shapes();
  countryside(s);
  highway(s);
  s.plate(
    roundedRect(ISLAND * 2, ISLAND * 2, 11, 12),
    -SEA,
    [0, SEA, 0],
    CLAY.light,
    { bevel: 0.22 },
  );
  s.plate(
    roundedRect(ROADS_HALF * 2, ROADS_HALF * 2, 7, 10),
    0.13,
    [0, ROAD_TOP - 0.13, 0],
    ROAD,
    { bevel: 0 },
  );
  roadMarks(s);
  greenEdge(s);

  for (const cell of [...teamCells, ...Object.values(PLACE_CELLS).flat()]) {
    const { x, z } = cellCenter(cell);
    s.plate(plotOutline, PLOT_HEIGHT, [x, 0, z], CLAY.white, { bevel: 0.06 });
  }
  for (const cell of teamCells) {
    const { x, z } = cellCenter(cell);
    s.at([x, PLOT_HEIGHT, z], 0, () => {
      planter(s, [-1.3, 0, 4.42], 4.0);
      pine(s, [-4.55, 0, -3.5], 0.62);
    });
  }
  for (const { x, z } of LAMPS) lamp(s, [x, PLOT_HEIGHT, z]);
  return s.build();
}
