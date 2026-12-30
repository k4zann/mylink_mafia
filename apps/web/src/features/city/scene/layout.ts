import { seededRandom } from "./model/random";
import type { PlaceKey } from "./types";

/**
 * Where everything stands. The city is four by four blocks. On the screen x runs
 * down to the right and z runs down to the left. One unit is about a metre.
 */

export type Point = { x: number; z: number };
export type Cell = readonly [column: number, row: number];

export const GRID = 4;
/** From the middle of one block to the middle of the next. */
export const CELL = 14.5;
/** Half of a block; the rest of the cell is road. */
export const PLOT = 5.5;
export const PLOT_RADIUS = 2.4;
export const PLOT_HEIGHT = 0.16;
/** Half of the city with its outer road and green edge. */
export const ISLAND = 34;

export const TEAM_CELLS: Record<string, Cell> = {
  mydocs: [0, 0],
  leads: [0, 1],
  accounting: [0, 2],
  security: [0, 3],
  mytime: [1, 0],
  myteam: [2, 0],
  myhunt: [3, 0],
  hr: [3, 1],
};

export const PLACE_CELLS: Record<PlaceKey, readonly Cell[]> = {
  square: [[1, 1]],
  cafe: [[1, 2]],
  park: [[2, 1]],
  homes: [
    [1, 3],
    [2, 3],
  ],
  parking: [[2, 2]],
  new_district: [[3, 2]],
  lake: [[3, 3]],
};

export const PLACES = Object.keys(PLACE_CELLS) as PlaceKey[];

export const cellCenter = ([column, row]: Cell): Point => ({
  x: (column - (GRID - 1) / 2) * CELL,
  z: (row - (GRID - 1) / 2) * CELL,
});

export function placeCenter(place: PlaceKey): Point {
  const centers = PLACE_CELLS[place].map(cellCenter);
  return {
    x: centers.reduce((sum, { x }) => sum + x, 0) / centers.length,
    z: centers.reduce((sum, { z }) => sum + z, 0) / centers.length,
  };
}

export const cellIndex = ([column, row]: Cell) => row * GRID + column;

/** The block a point stands on, or null on a road. */
export function cellAt({ x, z }: Point): Cell | null {
  const column = Math.round(x / CELL + (GRID - 1) / 2);
  const row = Math.round(z / CELL + (GRID - 1) / 2);
  if (column < 0 || row < 0 || column >= GRID || row >= GRID) return null;
  const center = cellCenter([column, row]);
  const right = Math.abs(x - center.x);
  const left = Math.abs(z - center.z);
  // Blocks have round corners, and people cut them.
  const straight = PLOT - PLOT_RADIUS;
  const corner = Math.hypot(
    Math.max(0, right - straight),
    Math.max(0, left - straight),
  );
  return corner <= PLOT_RADIUS ? [column, row] : null;
}

const teamKeysByCell = new Map(
  Object.entries(TEAM_CELLS).map(([key, cell]) => [cellIndex(cell), key]),
);

/** Half of an open office, measured to the outside of its walls. */
export const OFFICE = 3.95;
/** People enter an office on its right side and walk behind the desks. */
export const AISLE = 1.4;

/** Two gaps in the furniture: beside the tennis table and beside the glass. */
const PASSAGES = { left: -2.68, right: 2.92 } as const;

/** From a seat in an office, given from its middle, to the aisle. */
export function wayToAisle({ x, z }: Point): Point[] {
  if (z > AISLE - 0.1) return [{ x, z: AISLE }];
  const passage = x > 0.1 ? PASSAGES.right : PASSAGES.left;
  const start = Math.max(z, x > 0.1 ? -0.3 : -1.15);
  return [
    { x: passage, z: start },
    { x: passage, z: AISLE },
  ];
}

/** The team whose walls are around this point. */
export function officeAt(point: Point): string | null {
  const cell = cellAt(point);
  if (!cell) return null;
  const key = teamKeysByCell.get(cellIndex(cell));
  if (!key) return null;
  const center = cellCenter(cell);
  const reach = Math.max(
    Math.abs(point.x - center.x),
    Math.abs(point.z - center.z),
  );
  return reach < OFFICE ? key : null;
}

export type Pose = "stand" | "sit" | "type" | "talk" | "cheer";

/** A place for one person. `face` turns around y; 0 looks down to the left. */
export type Spot = Point & {
  face: number;
  pose: Pose;
  /** How deep swimmers are in the water. */
  deep?: number;
};

const facing = (x: number, z: number, toX: number, toZ: number) =>
  Math.atan2(toX - x, toZ - z);

const moved = (cell: Cell, spot: Spot): Spot => {
  const center = cellCenter(cell);
  return { ...spot, x: spot.x + center.x, z: spot.z + center.z };
};

export const DESKS = [-2.95, -1.5, -0.05, 1.4, 2.85] as const;
export const DESK_Z = 3.0;
export const MEETING = { x: 2.15, z: -1.75, stools: 6, reach: 1.22 } as const;

/** The high table with laptops between the glass and the aisle. */
export const BAR = { x: 1.2, z: 0.83, width: 2.6, stoolZ: 0.34 } as const;
export const BAR_STOOLS = [1.2, 2.05, 0.35] as const;
/** A soft seat at the coffee table. */
export const POUF = { x: -0.85, z: -2.1 } as const;

const SOFA_SPOTS: Spot[] = [-2.32, -1.48].map((x) => ({
  x,
  z: -3.06,
  face: 0.25,
  pose: "sit",
}));

/** Twelve places. The first five are the desks. */
const DESK_SPOTS: Spot[] = [
  ...DESKS.map((x): Spot => ({ x, z: DESK_Z - 0.72, face: 0, pose: "type" })),
  ...BAR_STOOLS.map((x): Spot => ({ x, z: BAR.stoolZ, face: 0, pose: "type" })),
  { ...POUF, face: -0.9, pose: "sit" },
  { x: -2.6, z: -1.3, face: 0.7, pose: "stand" },
  ...SOFA_SPOTS,
];

/**
 * Twelve places: stools, then people standing around them, then the sofa. The
 * sofa has the same numbers as in `DESK_SPOTS`, so it is one member's in both.
 */
const MEETING_SPOTS: Spot[] = [
  // The first seats are on the far side, so that faces are seen, not backs.
  ...[3, 4, 2, 5, 1, 0].map((order): Spot => {
    const angle = Math.PI / 4 + (order * Math.PI * 2) / MEETING.stools;
    const x = MEETING.x + Math.sin(angle) * MEETING.reach;
    const z = MEETING.z + Math.cos(angle) * MEETING.reach;
    return { x, z, face: facing(x, z, MEETING.x, MEETING.z), pose: "talk" };
  }),
  ...[
    [3.42, -3.3],
    [0.8, -0.42],
    [1.86, -3.46],
    [1.0, -3.36],
  ].map(
    ([x, z]): Spot => ({
      x,
      z,
      face: facing(x, z, MEETING.x, MEETING.z),
      pose: "stand",
    }),
  ),
  ...SOFA_SPOTS,
];

const DOORSTEP_SPOTS: Spot[] = [
  [4.85, 2.7],
  [4.85, 0.1],
  [4.85, 3.6],
  [4.85, -0.8],
  [4.85, -1.7],
  [4.85, -2.6],
  [-0.3, 4.75],
  [-1.2, 4.75],
  [-2.1, 4.75],
  [0.6, 4.75],
  [1.5, 4.75],
  [2.4, 4.75],
].map(([x, z]) => ({ x, z, face: Math.PI / 3, pose: "stand" }));

/** A box that nobody stands in: its middle and half of its sides. */
type Obstacle = readonly [x: number, z: number, halfX: number, halfZ: number];

const box = (x: number, z: number, half: number): Obstacle => [
  x,
  z,
  half,
  half,
];

/**
 * Adds places to stand where a block is still free, for days when many people
 * come. The nearest to `middle` fill up first.
 */
function withCrowd(
  spots: Spot[],
  obstacles: readonly Obstacle[],
  middle: Point,
  step = 0.95,
): Spot[] {
  const random = seededRandom(5);
  const crowd: Spot[] = [];
  const rows = Math.ceil(PLOT / (step * 0.87));
  for (let row = -rows; row <= rows; row++)
    for (let column = -rows; column <= rows; column++) {
      // Nobody stands exactly in line.
      const x = (column + (row % 2) / 2) * step + (random() - 0.5) * 0.12;
      const z = row * step * 0.87 + (random() - 0.5) * 0.12;
      const straight = PLOT - PLOT_RADIUS;
      const corner = Math.hypot(
        Math.max(0, Math.abs(x) - straight),
        Math.max(0, Math.abs(z) - straight),
      );
      const isFree =
        corner < PLOT_RADIUS - 0.45 &&
        Math.max(Math.abs(x), Math.abs(z)) < PLOT - 0.45 &&
        spots.every((spot) => Math.hypot(spot.x - x, spot.z - z) > 0.85) &&
        obstacles.every(
          ([boxX, boxZ, halfX, halfZ]) =>
            Math.abs(x - boxX) > halfX + 0.32 ||
            Math.abs(z - boxZ) > halfZ + 0.32,
        );
      const face = Math.PI / 4 + (random() - 0.5) * 2;
      if (isFree) crowd.push({ x, z, face, pose: "stand" });
    }
  const far = ({ x, z }: Point) => Math.hypot(x - middle.x, z - middle.z);
  crowd.sort((a, b) => far(a) - far(b));
  // People stand close to each other only when there is no other room.
  const roomy: Spot[] = [];
  for (const spot of crowd)
    if (
      [...spots, ...roomy].every(
        ({ x, z }) => Math.hypot(spot.x - x, spot.z - z) > 1.5,
      )
    )
      roomy.push(spot);
  return [...spots, ...roomy, ...crowd.filter((spot) => !roomy.includes(spot))];
}

/** Where the café's tables stand, and how far its stools are from them. */
export const CAFE_TABLES = [
  [-2.6, 1.7],
  [0.5, 2.5],
  [-1.4, 4.0],
  [3.3, 1.9],
  [2.5, 4.1],
] as const;
export const CAFE_STOOL = 0.86;

const CAFE_SPOTS: Spot[] = [0, 1, 2, 3].flatMap((seat) =>
  CAFE_TABLES.map(([tableX, tableZ]): Spot => {
    const angle = [Math.PI, 0.5 * Math.PI, 1.5 * Math.PI, 0][seat];
    const x = tableX + Math.sin(angle) * CAFE_STOOL;
    const z = tableZ + Math.cos(angle) * CAFE_STOOL;
    return { x, z, face: facing(x, z, tableX, tableZ), pose: "sit" };
  }),
);

const SQUARE_SPOTS: Spot[] = [
  [1.6, 3.1],
  [-0.4, 3.6],
  [3.4, 1.2],
  [2.9, 2.9],
  [-2.4, 3.0],
].map(([x, z]) => ({ x, z, face: Math.PI / 4, pose: "stand" }));

/** People around the monument, one after another from `start`. */
const ring = (
  count: number,
  radius: number,
  shift: number,
  start = Math.PI / 4,
): Spot[] =>
  Array.from({ length: count }, (_, index) => {
    const angle = start + ((index + shift) * Math.PI * 2) / count;
    return {
      x: Math.sin(angle) * radius,
      z: Math.cos(angle) * radius,
      face: angle + Math.PI,
      pose: "cheer",
    };
  });

/**
 * Circles around the monument; people of the outer ones look between the inner
 * ones. The last circle starts at the back and leaves out benches and the stage.
 */
const CELEBRATION_SPOTS = [
  ...ring(14, 2.75, 0),
  ...ring(20, 3.95, 0.5),
  ...ring(38, 4.98, 0, (Math.PI * 5) / 4).filter(
    ({ x, z }) =>
      Math.hypot(x + 2.9, z - 4.6) > 1 &&
      Math.hypot(x - 4.6, z + 1.4) > 1 &&
      // The feet of the golden arch.
      Math.hypot(x + 4.75, z + 1.15) > 0.8 &&
      Math.hypot(x + 1.15, z + 4.75) > 0.8 &&
      (x > -3.6 || Math.abs(z - 0.95) > 1.7),
  ),
];

const PARK_SPOTS: Spot[] = [
  { x: 3.3, z: 1.5, face: 0.9, pose: "stand" },
  { x: -1.7, z: 3.5, face: 1.0, pose: "stand" },
  { x: 3.1, z: -1.6, face: 0.3, pose: "stand" },
  { x: 1.1, z: 4.1, face: 0.6, pose: "stand" },
  { x: -3.4, z: 0.4, face: 0.9, pose: "stand" },
  { x: 4.2, z: 0.0, face: 0.2, pose: "stand" },
];

const HOME_SPOTS: Spot[] = [
  { x: 0.5, z: 0.1, face: 0.8, pose: "stand" },
  { x: -1.5, z: 4.75, face: 0.4, pose: "stand" },
  { x: 4.8, z: -1.6, face: 1.1, pose: "stand" },
  { x: 4.8, z: 3.9, face: 0.8, pose: "stand" },
];

const BEACH_SPOTS: Spot[] = [
  { x: -3.7, z: -1.3, face: 0.8, pose: "sit" },
  { x: -1.1, z: -3.6, face: 0.6, pose: "sit" },
  { x: 1.6, z: -3.9, face: 0.4, pose: "sit" },
  { x: 3.9, z: -2.2, face: 0, pose: "stand" },
  { x: -4.2, z: 2.0, face: 1.4, pose: "stand" },
];

const CAFE_OBSTACLES: Obstacle[] = [
  // The house and what it hides from the camera.
  [-0.6, -2.6, 5.1, 3.1],
  box(4.75, -0.5, 0.4),
  box(-4.7, -4.2, 0.4),
  ...CAFE_TABLES.map(([x, z]) => box(x, z, 0.6)),
];

const PARK_OBSTACLES: Obstacle[] = [
  [0.35, 1.0, 2.4, 1.7],
  box(-1.3, -1.7, 1.4),
  box(-4.1, 3.9, 0.5),
  box(-3.3, 4.5, 0.4),
  box(2.2, -3.9, 0.5),
  box(4.3, -4.2, 0.4),
  box(0.4, -4.1, 0.4),
  box(4.4, 3.7, 0.4),
  box(-4.3, -1.2, 0.4),
  box(-3.6, -4.0, 0.4),
  box(3.9, -1.9, 0.6),
  box(-3.5, 2.2, 0.6),
  box(2.65, 3.1, 0.4),
  box(-3.0, 3.2, 0.2),
  box(3.2, -0.6, 0.2),
  [0.4, 4.75, 1.1, 0.3],
];

const HOME_OBSTACLES: Obstacle[] = [
  ...[-2.7, 2.35].flatMap((z) =>
    [-2.55, 2.35].flatMap((x): Obstacle[] => [
      [x, z, 1.8, 1.4],
      [x - 1.55, z + 1.55, 0.4, 0.2],
    ]),
  ),
  box(4.75, -4.2, 0.4),
  box(-4.8, 0.3, 0.4),
  box(4.8, 2.2, 0.4),
  box(-0.1, -4.7, 0.4),
];

const BEACH_OBSTACLES: Obstacle[] = [
  [0, 1.75, 4.9, 2.9],
  box(-4.3, -2.0, 0.1),
  box(-1.7, -4.35, 0.1),
  box(1.1, -4.5, 0.1),
  ...BEACH_SPOTS.slice(0, 3).map(({ x, z }) => box(x, z, 0.5)),
  box(4.4, -4.1, 0.4),
  box(-4.4, -4.4, 0.4),
  box(4.4, -2.9, 0.2),
];

const LAKE_SPOTS: Spot[] = [
  ...withCrowd(BEACH_SPOTS, BEACH_OBSTACLES, { x: 0, z: -1 }, 0.9),
  // When the beach is full, people swim: everywhere but around the boat and the ring.
  ...withCrowd(
    [],
    [
      [0, -2.8, 6, 2.6],
      [0, 5.2, 6, 1.4],
      [-5, 1.75, 1.35, 3],
      [5, 1.75, 1.35, 3],
      box(1.0, 2.1, 0.6),
      box(-2.0, 2.7, 0.3),
    ],
    { x: 0, z: 1.5 },
  ).map((spot): Spot => ({ ...spot, deep: 0.72 })),
];

const spread = (place: PlaceKey, spots: Spot[]) =>
  spots.flatMap((spot) => PLACE_CELLS[place].map((cell) => moved(cell, spot)));

/** The square takes those for whom the café or the park next to it is too full. */
const OVERFLOW = spread(
  "square",
  withCrowd(
    SQUARE_SPOTS,
    [
      box(0, 0, 1.8),
      box(-2.9, 4.6, 0.7),
      box(4.6, -1.4, 0.7),
      box(-4.15, 4.15, 0.9),
      box(-4.15, -4.15, 0.9),
      box(4.15, -4.15, 0.9),
      [-4.5, 0.95, 0.8, 1.7],
    ],
    { x: 1, z: 2 },
  ).slice(SQUARE_SPOTS.length),
);

export type SharedPlace =
  "square" | "celebration" | "cafe" | "park" | "homes" | "lake";

/** Seats that anyone may take, in the order in which they fill up. */
export const SHARED_SPOTS: Record<SharedPlace, Spot[]> = {
  square: spread("square", SQUARE_SPOTS),
  celebration: spread("square", CELEBRATION_SPOTS),
  cafe: [
    ...spread(
      "cafe",
      withCrowd(CAFE_SPOTS, CAFE_OBSTACLES, { x: 0.5, z: 2.5 }),
    ),
    ...OVERFLOW,
  ],
  park: [
    ...spread("park", withCrowd(PARK_SPOTS, PARK_OBSTACLES, { x: 2, z: 2 })),
    ...OVERFLOW,
  ],
  homes: spread(
    "homes",
    withCrowd(HOME_SPOTS, HOME_OBSTACLES, { x: 0.5, z: 1 }),
  ),
  lake: spread("lake", LAKE_SPOTS),
};

export type TeamPlace = "desk" | "meeting" | "doorstep";

const TEAM_SPOTS: Record<TeamPlace, Spot[]> = {
  desk: DESK_SPOTS,
  meeting: MEETING_SPOTS,
  doorstep: DOORSTEP_SPOTS,
};

export const teamSpots = (key: string, place: TeamPlace) =>
  TEAM_SPOTS[place].map((spot) => moved(TEAM_CELLS[key], spot));

/** Every member keeps the same seat, so `seat` is their number in the team. */
export function teamSpot(key: string, place: TeamPlace, seat: number): Spot {
  // Teams are smaller than this; member thirteen would share a seat.
  const spots = TEAM_SPOTS[place];
  return moved(TEAM_CELLS[key], spots[seat % spots.length]);
}
