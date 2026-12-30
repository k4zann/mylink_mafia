import { CLAY, GLOW, TOY } from "./palette";
import type { Shapes, Triple } from "./shapes";

/** The same sequence every time, so that the city never changes between visits. */
export function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const TREE = "#ccd6f4";
const TREE_LIGHT = "#d9e1f8";

export function pine(
  s: Shapes,
  [x, y, z]: Triple,
  size = 1,
  color: string = TREE,
) {
  s.cylinder(0.12 * size, 0.3 * size, [x, y, z], CLAY.deep, {
    steps: 8,
    bevel: 0,
  });
  s.cone(0.72 * size, 2.5 * size, [x, y + 0.2 * size, z], color, { steps: 18 });
}

export function roundTree(
  s: Shapes,
  [x, y, z]: Triple,
  size = 1,
  color: string = TREE_LIGHT,
) {
  s.cylinder(0.1 * size, 0.7 * size, [x, y, z], CLAY.deep, {
    steps: 8,
    bevel: 0,
  });
  s.sphere(0.78 * size, [x, y + 1.25 * size, z], color, { steps: 20 });
}

export function bush(
  s: Shapes,
  [x, y, z]: Triple,
  size = 0.26,
  color: string = TREE_LIGHT,
) {
  s.sphere(size, [x, y + size * 0.7, z], color, { steps: 12 });
}

const LAMP_HEIGHT = 2.5;

export function lamp(s: Shapes, [x, y, z]: Triple) {
  s.cylinder(0.12, 0.08, [x, y, z], CLAY.mid, { steps: 10, bevel: 0.02 });
  s.cylinder(0.04, LAMP_HEIGHT, [x, y, z], CLAY.mid, { steps: 6, bevel: 0 });
  s.sphere(0.2, [x, y + LAMP_HEIGHT + 0.1, z], "#fbeecb", {
    steps: 12,
    glow: GLOW.lamp,
  });
}

export function bench(s: Shapes, at: Triple, turn: number, length = 1.5) {
  s.at(at, turn, () => {
    for (const side of [-1, 1])
      s.box([0.09, 0.36, 0.42], [side * length * 0.38, 0.18, 0], CLAY.deep);
    s.slab([length, 0.09, 0.5], [0, 0.36, 0], CLAY.mid, { bevel: 0.03 });
    s.pillow([length, 0.42, 0.09], [0, 0.7, -0.24], CLAY.mid, {
      radius: 0.04,
      turn: [-0.16, 0, 0],
    });
  });
}

/** A round tree in a low box with benches, as at the corners of the square. */
export function boxedTree(s: Shapes, at: Triple, turn: number) {
  s.at(at, turn, () => {
    s.slab([1.7, 0.34, 1.7], [0, 0, 0], CLAY.light, { radius: 0.25 });
    s.slab([1.35, 0.05, 1.35], [0, 0.33, 0], CLAY.shade, { radius: 0.15 });
    roundTree(s, [0, 0.3, 0], 1.02);
    bush(s, [0.45, 0.36, 0.5], 0.2);
    bush(s, [-0.5, 0.36, 0.4], 0.17);
  });
}

/** A long box of round bushes standing along x. */
export function planter(s: Shapes, at: Triple, length: number, turn = 0) {
  s.at(at, turn, () => {
    s.slab([length, 0.26, 0.56], [0, 0, 0], CLAY.light, { radius: 0.2 });
    const count = Math.round(length / 0.72);
    for (let index = 0; index < count; index++) {
      const x = ((index + 0.5) / count - 0.5) * (length - 0.2);
      bush(s, [x, 0.24, 0], index % 2 ? 0.2 : 0.23);
    }
  });
}

const FLOWERS = [TOY.coral, TOY.yellow, TOY.pink, "#ffffff", TOY.purple];

export function flowerBed(
  s: Shapes,
  at: Triple,
  [width, depth]: readonly [number, number],
  turn = 0,
) {
  s.at(at, turn, () => {
    s.slab([width, 0.2, depth], [0, 0, 0], CLAY.white, { radius: 0.18 });
    s.slab([width - 0.18, 0.05, depth - 0.18], [0, 0.18, 0], "#a9e3c4", {
      radius: 0.12,
      bevel: 0.02,
    });
    const random = seededRandom(Math.round(width * 97 + depth * 13));
    const count = Math.round(width * depth * 11);
    for (let index = 0; index < count; index++) {
      s.sphere(
        0.075,
        [
          (random() - 0.5) * (width - 0.36),
          0.28,
          (random() - 0.5) * (depth - 0.36),
        ],
        FLOWERS[index % FLOWERS.length],
        { steps: 7 },
      );
    }
  });
}
