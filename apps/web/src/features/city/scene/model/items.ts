import { CatmullRomCurve3, Vector3 } from "three";
import { AISLE } from "../layout";
import { bush, flowerBed, pine, roundTree } from "./nature";
import { CLAY, GLASS, GLOW, TOY, teamAccent } from "./palette";
import { Shapes, type Triple } from "./shapes";

const FLOOR = 0.07;

function coffeeMachine(s: Shapes, accent: string) {
  s.at([-3.45, FLOOR + 0.87, -0.35], Math.PI / 2, () => {
    s.slab([0.62, 0.12, 0.5], [0, 0, 0.04], CLAY.ink, { radius: 0.05 });
    s.slab([0.62, 0.66, 0.26], [0, 0.1, -0.1], accent, { radius: 0.07 });
    s.slab([0.62, 0.24, 0.5], [0, 0.56, 0.02], accent, { radius: 0.07 });
    s.box([0.34, 0.1, 0.02], [0, 0.69, 0.28], "#ffe9b0", { glow: GLOW.window });
    s.box([0.09, 0.12, 0.1], [0, 0.5, 0.12], CLAY.ink);
    s.cylinder(0.07, 0.13, [0, 0.12, 0.12], "#ffffff", { steps: 12, bevel: 0 });
    s.cylinder(0.17, 0.2, [0, 0.8, -0.04], "#8a5a3c", { steps: 14 });
  });
}

function aquarium(s: Shapes) {
  s.at([-0.4, FLOOR, -3.32], 0, () => {
    s.slab([1.2, 0.62, 0.52], [0, 0, 0], CLAY.navy, { radius: 0.06 });
    s.slab([1.14, 0.62, 0.46], [0, 0.62, 0], "#6fd0f2", {
      radius: 0.05,
      glow: "#2f86b8",
    });
    s.slab([1.14, 0.1, 0.47], [0, 0.62, 0], "#f3d9a0", { radius: 0.05 });
    s.slab([1.2, 0.1, 0.52], [0, 1.24, 0], CLAY.navy, { radius: 0.06 });
    for (const [x, y, color] of [
      [-0.32, 0.98, TOY.coral],
      [0.12, 1.1, TOY.yellow],
      [0.34, 0.86, TOY.coral],
      [-0.08, 0.82, "#ffffff"],
    ] as const) {
      s.sphere(0.085, [x, y, 0.24], color, {
        steps: 10,
        scale: [1.35, 0.85, 0.5],
        glow: "#40302a",
      });
      s.box([0.08, 0.1, 0.03], [x - 0.13, y, 0.24], color, {
        turn: [0, 0, Math.PI / 4],
      });
    }
    for (const x of [-0.46, 0.02, 0.48])
      s.cone(0.06, 0.34, [x, 0.7, 0.23], "#3fae7a", { steps: 8 });
  });
}

function arcade(s: Shapes) {
  s.at([-3.32, FLOOR, -3.3], 0.55, () => {
    s.slab([0.74, 0.86, 0.68], [0, 0, 0], TOY.coral, { radius: 0.06 });
    s.slab([0.74, 0.96, 0.4], [0, 0.82, -0.14], TOY.coral, { radius: 0.06 });
    s.pillow([0.56, 0.44, 0.05], [0, 1.24, 0.08], CLAY.ink, {
      radius: 0.02,
      turn: [-0.18, 0, 0],
    });
    s.box([0.46, 0.34, 0.03], [0, 1.24, 0.11], "#7fe3ff", {
      turn: [-0.18, 0, 0],
      glow: "#59c8ff",
    });
    s.box([0.62, 0.17, 0.05], [0, 1.63, 0.08], TOY.yellow, {
      glow: "#ffcf40",
    });
    s.slab([0.66, 0.06, 0.34], [0, 0.86, 0.2], CLAY.ink, { radius: 0.03 });
    s.cylinder(0.02, 0.13, [-0.16, 0.9, 0.22], "#ffffff", {
      steps: 6,
      bevel: 0,
    });
    s.sphere(0.055, [-0.16, 1.05, 0.22], TOY.yellow, { steps: 8 });
    for (const x of [0.08, 0.2])
      s.cylinder(0.04, 0.04, [x, 0.91, 0.22], "#7fe3ff", {
        steps: 8,
        bevel: 0,
      });
  });
}

function tennisTable(s: Shapes) {
  s.at([-1.15, FLOOR, -0.35], 0, () => {
    s.slab([2.3, 0.07, 1.24], [0, 0.6, 0], "#2f7fe0", {
      radius: 0.03,
      bevel: 0.01,
    });
    s.box([2.3, 0.01, 0.04], [0, 0.676, 0], "#ffffff");
    for (const side of [-1, 1]) {
      s.box([2.3, 0.01, 0.04], [0, 0.676, side * 0.59], "#ffffff");
      s.box([0.04, 0.01, 1.2], [side * 1.12, 0.676, 0], "#ffffff");
      for (const depth of [-1, 1])
        s.box([0.07, 0.6, 0.07], [side * 0.85, 0.3, depth * 0.45], CLAY.navy);
    }
    s.box([0.03, 0.17, 1.4], [0, 0.76, 0], "#e6eefe");
    s.at([0.62, 0.7, 0.24], 0.7, () => {
      s.cylinder(0.12, 0.03, [0, 0, 0], TOY.coral, { steps: 14, bevel: 0 });
      s.box([0.05, 0.03, 0.14], [0, 0.015, 0.16], TOY.wood);
    });
    s.sphere(0.045, [-0.5, 0.72, -0.2], "#ffffff", { steps: 8 });
  });
}

function bicycle(s: Shapes, at: Triple, color: string) {
  s.at(at, 0, () => {
    for (const x of [-0.34, 0.34]) {
      s.ring(0.25, 0.035, [x, 0.28, 0], CLAY.ink, { steps: 18 });
      s.sphere(0.05, [x, 0.28, 0], CLAY.deep, { steps: 6 });
    }
    const bar = (from: [number, number], to: [number, number]) => {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      s.pillow(
        [length, 0.055, 0.055],
        [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0],
        color,
        {
          radius: 0.02,
          steps: 1,
          turn: [0, 0, Math.atan2(to[1] - from[1], to[0] - from[0])],
        },
      );
    };
    bar([-0.34, 0.28], [-0.12, 0.6]);
    bar([-0.34, 0.28], [0.0, 0.28]);
    bar([0, 0.28], [-0.12, 0.6]);
    bar([-0.12, 0.58], [0.24, 0.6]);
    bar([0, 0.28], [0.24, 0.6]);
    bar([0.34, 0.28], [0.22, 0.76]);
    s.pillow([0.22, 0.06, 0.11], [-0.14, 0.67, 0], CLAY.ink, { radius: 0.025 });
    s.pillow([0.06, 0.05, 0.38], [0.22, 0.78, 0], CLAY.ink, { radius: 0.02 });
  });
}

function bikeRack(s: Shapes) {
  s.at([2.35, 0, 4.72], 0, () => {
    s.slab([3.1, 0.05, 0.8], [-0.2, 0, 0], CLAY.shade, { radius: 0.12 });
    for (const [index, color] of [TOY.blue, TOY.coral, TOY.yellow].entries())
      bicycle(s, [-1.22 + index * 1.02, 0.05, 0], color);
  });
}

const BULBS = ["#ffb59c", "#ffe08a", "#a9d4ff", "#e3b5ff", "#ffffff"];

/** Bulbs on a hanging wire between two poles or walls. */
export function lightString(
  s: Shapes,
  from: Triple,
  to: Triple,
  { sag = 0.45, bulbs = 11 }: { sag?: number; bulbs?: number } = {},
) {
  const middle = new Vector3(
    (from[0] + to[0]) / 2,
    (from[1] + to[1]) / 2 - sag,
    (from[2] + to[2]) / 2,
  );
  const curve = new CatmullRomCurve3([
    new Vector3(...from),
    middle,
    new Vector3(...to),
  ]);
  s.tube(curve, 0.014, CLAY.deep, { steps: 12 });
  for (let index = 0; index < bulbs; index++) {
    const { x, y, z } = curve.getPoint((index + 0.5) / bulbs);
    const color = BULBS[index % BULBS.length];
    s.sphere(0.095, [x, y - 0.07, z], color, { steps: 8, glow: color });
  }
}

function garlands(s: Shapes) {
  const poles: Triple[] = [
    [-5.0, 0, 1.6],
    [-4.3, 0, 5.0],
    [-1.2, 0, 5.12],
    [1.9, 0, 5.12],
    [3.9, 0, 5.05],
    [5.05, 0, 3.7],
    [5.1, 0, 0.3],
    [5.1, 0, -3.1],
  ];
  for (const [x, , z] of poles) {
    s.cylinder(0.045, 2.5, [x, 0, z], CLAY.mid, { steps: 6, bevel: 0 });
    s.sphere(0.08, [x, 2.52, z], "#ffffff", { steps: 8 });
  }
  for (let index = 0; index + 1 < poles.length; index++) {
    const [ax, , az] = poles[index];
    const [bx, , bz] = poles[index + 1];
    lightString(s, [ax, 2.45, az], [bx, 2.45, bz]);
    lightString(s, [ax, 1.95, az], [bx, 1.95, bz], { sag: 0.3, bulbs: 9 });
  }
}

/** The company's two rings and three lines, as on the prototype's sign. */
function neonSign(s: Shapes, accent: string) {
  // It stands over the path to the door, so it is there when the building is open.
  s.at([4.75, 0.5, AISLE], Math.PI / 2, () => {
    for (const side of [-1, 1])
      s.box([0.09, 1.9, 0.09], [side * 0.92, 0.53, -0.05], CLAY.deep);
    s.pillow([2.1, 1.06, 0.16], [0, 1.95, 0], CLAY.ink, { radius: 0.07 });
    for (const [x, color] of [
      [-0.56, "#ffffff"],
      [-0.22, "#8fd0ff"],
    ] as const)
      s.ring(0.27, 0.05, [x, 1.95, 0.1], color, { glow: color, steps: 22 });
    for (const [index, width] of [0.62, 0.62, 0.42].entries())
      s.box(
        [width, 0.08, 0.05],
        [0.42 + (width - 0.62) / 2, 2.2 - index * 0.25, 0.1],
        index === 1 ? accent : "#ffffff",
        { glow: index === 1 ? accent : "#ffffff" },
      );
  });
}

function garden(s: Shapes) {
  flowerBed(s, [4.72, 0, -1.9], [0.85, 3.0]);
  flowerBed(s, [-4.55, 0, 3.35], [0.85, 1.9]);
  roundTree(s, [4.7, 0.15, -3.0], 0.72, TOY.leaf);
  roundTree(s, [4.75, 0.15, -0.05], 0.55, "#8fe0b4");
  pine(s, [-4.6, 0.15, 2.5], 0.62, TOY.green);
  roundTree(s, [-4.5, 0.15, 4.2], 0.55, TOY.leaf);
  bush(s, [4.5, 0.2, -2.1], 0.26, TOY.leaf);
}

const ITEMS: Record<
  string,
  { indoors: boolean; draw: (s: Shapes, accent: string) => void }
> = {
  coffee_machine: { indoors: true, draw: coffeeMachine },
  aquarium: { indoors: true, draw: aquarium },
  arcade: { indoors: true, draw: arcade },
  tennis_table: { indoors: true, draw: tennisTable },
  bike_rack: { indoors: false, draw: bikeRack },
  garlands: { indoors: false, draw: garlands },
  neon_sign: { indoors: false, draw: neonSign },
  garden: { indoors: false, draw: garden },
};

function greenhouse(s: Shapes) {
  s.at([4.5, 0, -2.5], 0, () => {
    s.slab([1.5, 0.22, 2.7], [0, 0, 0], CLAY.light, { radius: 0.1 });
    for (const z of [-0.9, -0.3, 0.3, 0.9])
      bush(s, [0, 0.3, z], 0.3, z > 0 ? TOY.leaf : TOY.green);
    for (const z of [-1.2, 0, 1.2])
      s.ring(0.66, 0.04, [0, 0.62, z], "#ffffff", { steps: 14, arc: Math.PI });
    for (const z of [-1.2, 0, 1.2])
      for (const side of [-1, 1])
        s.box([0.07, 0.5, 0.07], [side * 0.66, 0.4, z], "#ffffff");
  });
}

/** Two figures holding hands: the art object of a team that helps others. */
function togetherSculpture(s: Shapes) {
  s.at([4.2, 0, 4.2], Math.PI / 4, () => {
    s.cylinder(0.85, 0.26, [0, 0, 0], CLAY.white, { steps: 28, bevel: 0.06 });
    for (const [side, color] of [
      [-1, TOY.blue],
      [1, TOY.gold],
    ] as const) {
      s.ring(0.5, 0.13, [side * 0.33, 0.26, 0], color, { arc: Math.PI });
      s.sphere(0.24, [side * 0.33, 1.2, 0], color, { steps: 16 });
    }
  });
}

function turbineMast(s: Shapes) {
  s.at(TURBINE, 0, () => {
    s.cylinder(0.42, 0.14, [0, 0, 0], CLAY.light);
    s.lathe(
      [
        [0.17, 0],
        [0.08, TURBINE_HEIGHT],
      ],
      [0, 0.1, 0],
      "#ffffff",
      { steps: 12 },
    );
    s.pillow([0.26, 0.26, 0.5], [0, TURBINE_HEIGHT + 0.1, 0], "#ffffff", {
      radius: 0.1,
      turn: [0, Math.PI / 4, 0],
    });
  });
}

const AWARD_ITEMS: Record<string, (s: Shapes) => void> = {
  best_idea: turbineMast,
  learning_champions: greenhouse,
  best_cooperation: togetherSculpture,
};

/** The wind turbine's place in the block; its blades turn on their own. */
export const TURBINE: Triple = [-4.6, 0, 4.4];
export const TURBINE_HEIGHT = 6.2;

export function turbineBladesGeometry() {
  const s = new Shapes();
  s.sphere(0.17, [0, 0, 0], TOY.blue, { steps: 12 });
  for (let index = 0; index < 3; index++)
    s.at([0, 0, 0], [0, 0, (index * Math.PI * 2) / 3], () => {
      s.pillow([0.24, 1.8, 0.05], [0, 0.98, 0], "#ffffff", { radius: 0.024 });
      s.box([0.24, 0.26, 0.055], [0, 1.72, 0], TOY.blue);
    });
  return s.build();
}

export const isIndoors = (item: string) => ITEMS[item]?.indoors ?? false;

/** Everything a team can get, except for what it gets from its level. */
export const isKnownItem = (key: string) => key in ITEMS || key in AWARD_ITEMS;

/** One purchase or award of a team, in its place in the block. */
export function itemGeometry(team: string, item: string) {
  const s = new Shapes();
  if (item in ITEMS) ITEMS[item].draw(s, teamAccent(team));
  else AWARD_ITEMS[item]?.(s);
  return s.build();
}

/** Without a table for tennis the middle of the room has two soft seats. */
export function seatsGeometry(team: string) {
  const s = new Shapes();
  s.cylinder(0.36, 0.32, [-1.5, FLOOR, -0.4], teamAccent(team), { bevel: 0.1 });
  s.cylinder(0.36, 0.32, [-0.55, FLOOR, -0.15], GLASS.blue, { bevel: 0.1 });
  return s.build();
}
