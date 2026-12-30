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
export type Spot = Point & { face: number; pose: Pose };

const facing = (x: number, z: number, toX: number, toZ: number) =>
  Math.atan2(toX - x, toZ - z);

const moved = (cell: Cell, spot: Spot): Spot => {
  const center = cellCenter(cell);
  return { ...spot, x: spot.x + center.x, z: spot.z + center.z };
};

export const DESKS = [-2.95, -1.5, -0.05, 1.4, 2.85] as const;
export const DESK_Z = 3.0;
export const MEETING = { x: 2.15, z: -1.75, stools: 6, reach: 1.22 } as const;

const DESK_SPOTS: Spot[] = DESKS.map((x) => ({
  x,
  z: DESK_Z - 0.72,
  face: 0,
  pose: "type",
}));

const MEETING_SPOTS: Spot[] = Array.from(
  { length: MEETING.stools },
  (_, index) => {
    // The first seats are on the far side, so that faces are seen, not backs.
    const order = [3, 4, 2, 5, 1, 0][index];
    const angle = Math.PI / 4 + (order * Math.PI * 2) / MEETING.stools;
    const x = MEETING.x + Math.sin(angle) * MEETING.reach;
    const z = MEETING.z + Math.cos(angle) * MEETING.reach;
    return { x, z, face: facing(x, z, MEETING.x, MEETING.z), pose: "talk" };
  },
);

const DOORSTEP_SPOTS: Spot[] = [
  { x: 4.85, z: 2.7, face: Math.PI / 3, pose: "stand" },
  { x: 4.85, z: 0.1, face: Math.PI / 3, pose: "stand" },
];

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

const ring = (count: number, radius: number, shift: number): Spot[] =>
  Array.from({ length: count }, (_, index) => {
    const angle = Math.PI / 4 + ((index + shift) * Math.PI * 2) / count;
    return {
      x: Math.sin(angle) * radius,
      z: Math.cos(angle) * radius,
      face: angle + Math.PI,
      pose: "cheer",
    };
  });

/** Two circles around the monument; people of the outer one look between the inner ones. */
const CELEBRATION_SPOTS = [...ring(14, 2.75, 0), ...ring(20, 3.95, 0.5)];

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

const LAKE_SPOTS: Spot[] = [
  { x: -3.7, z: -1.3, face: 0.8, pose: "sit" },
  { x: -1.1, z: -3.6, face: 0.6, pose: "sit" },
  { x: 1.6, z: -3.9, face: 0.4, pose: "sit" },
  { x: 3.9, z: -2.2, face: 0, pose: "stand" },
  { x: -4.2, z: 2.0, face: 1.4, pose: "stand" },
];

const spread = (place: PlaceKey, spots: Spot[]) =>
  spots.flatMap((spot) => PLACE_CELLS[place].map((cell) => moved(cell, spot)));

export type SharedPlace =
  "square" | "celebration" | "cafe" | "park" | "homes" | "lake";

/** Seats that anyone may take, in the order in which they fill up. */
export const SHARED_SPOTS: Record<SharedPlace, Spot[]> = {
  square: spread("square", SQUARE_SPOTS),
  celebration: spread("square", CELEBRATION_SPOTS),
  cafe: spread("cafe", CAFE_SPOTS),
  park: spread("park", PARK_SPOTS),
  homes: spread("homes", HOME_SPOTS),
  lake: spread("lake", LAKE_SPOTS),
};

export type TeamPlace = "desk" | "meeting" | "doorstep";

const TEAM_SPOTS: Record<TeamPlace, Spot[]> = {
  desk: DESK_SPOTS,
  meeting: MEETING_SPOTS,
  doorstep: DOORSTEP_SPOTS,
};

/** Every member keeps the same seat, so `seat` is their number in the team. */
export function teamSpot(key: string, place: TeamPlace, seat: number): Spot {
  const spots = TEAM_SPOTS[place];
  return moved(TEAM_CELLS[key], spots[seat % spots.length]);
}
