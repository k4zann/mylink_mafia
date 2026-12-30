import { CatmullRomCurve3, Vector3 } from "three";
import {
  CAFE_STOOL,
  CAFE_TABLES,
  type Cell,
  cellCenter,
  PLACE_CELLS,
  PLOT_HEIGHT,
} from "../layout";
import { type OutlinePoint, roundedRect, transformOutline } from "./geometry";
import { lightString } from "./items";
import { bench, boxedTree, bush, flowerBed, pine, roundTree } from "./nature";
import { CLAY, GLASS, GLOW, ROAD, TOY } from "./palette";
import { seededRandom } from "./random";
import { Shapes, type Triple } from "./shapes";

const TOWARDS_CAMERA = Math.PI / 4;

function square(s: Shapes) {
  s.cylinder(4.95, 0.04, [0, 0, 0], CLAY.light, { steps: 56, bevel: 0.02 });
  s.cylinder(4.8, 0.05, [0, 0, 0], CLAY.white, { steps: 56, bevel: 0.02 });
  s.cylinder(2.25, 0.06, [0, 0, 0], CLAY.light, { steps: 48, bevel: 0.02 });
  boxedTree(s, [-4.15, 0, 4.15], TOWARDS_CAMERA);
  boxedTree(s, [-4.15, 0, -4.15], TOWARDS_CAMERA);
  boxedTree(s, [4.15, 0, -4.15], TOWARDS_CAMERA);
  bench(s, [-2.9, 0, 4.6], Math.PI);
  bench(s, [4.6, 0, -1.4], -Math.PI / 2);
  for (const [x, z] of [
    [4.4, 3.6],
    [3.6, 4.4],
  ])
    bush(s, [x, 0.05, z], 0.3);
}

/** Two linked rings. The company's seventh year puts them on a golden step. */
export function monumentGeometry(sevenYears: boolean) {
  const s = new Shapes();
  s.cylinder(1.6, 0.26, [0, 0, 0], CLAY.light, { steps: 44, bevel: 0.08 });
  s.cylinder(1.22, 0.62, [0, 0.2, 0], CLAY.white, { steps: 44, bevel: 0.1 });
  let top = 0.82;
  if (sevenYears) {
    s.cylinder(1.27, 0.12, [0, 0.5, 0], TOY.gold, { steps: 44, bevel: 0.04 });
    s.cylinder(0.86, 0.3, [0, 0.82, 0], TOY.gold, { steps: 36, bevel: 0.08 });
    top = 1.12;
    for (let index = 0; index < 7; index++) {
      const angle = (index / 7) * Math.PI * 2;
      s.sphere(
        0.12,
        [Math.sin(angle) * 1.42, 0.34, Math.cos(angle) * 1.42],
        TOY.gold,
        { steps: 10, glow: GLOW.dim },
      );
    }
  }
  s.at([0, top + 0.88, 0], TOWARDS_CAMERA, () => {
    s.ring(0.8, 0.19, [-0.48, 0, 0], TOY.blue, {
      steps: 44,
      turn: [0, 0.5, 0],
      glow: "#0a3f7c",
    });
    s.ring(0.8, 0.19, [0.5, 0, 0], sevenYears ? TOY.gold : TOY.yellow, {
      steps: 44,
      turn: [0, -0.75, 0],
      glow: "#7a4f0a",
    });
  });
  return s.build();
}

function cafe(s: Shapes) {
  s.at([0.1, 0, -2.75], 0, () => {
    s.slab([8.2, 2.0, 3.7], [0, 0, 0], CLAY.shade, {
      radius: 0.12,
      glow: "#10204a",
    });
    s.box([7.7, 1.35, 0.06], [0, 0.95, 1.85], GLASS.pane, {
      glow: GLOW.window,
    });
    for (let index = 0; index <= 6; index++)
      s.box([0.1, 1.5, 0.12], [(index - 3) * 1.28, 0.9, 1.87], CLAY.deep);
    for (const z of [-1.05, 0, 1.05])
      s.box([0.06, 1.0, 0.8], [4.1, 1.0, z], "#a4d3de", {
        glow: GLOW.window,
      });
    s.slab([8.7, 0.3, 4.2], [0, 2.0, 0], CLAY.deep, {
      radius: 0.15,
      bevel: 0.08,
    });
    s.slab([8.2, 0.06, 3.7], [0, 2.29, 0], "#a9b8e2", {
      radius: 0.1,
      bevel: 0.02,
    });
    const stripes = 12;
    for (let index = 0; index < stripes; index++) {
      const x = ((index + 0.5) / stripes - 0.5) * 8.4;
      const color = index % 2 ? "#ffffff" : "#f2603f";
      s.box([8.4 / stripes, 0.06, 1.35], [x, 1.86, 2.5], color, {
        turn: [0.42, 0, 0],
      });
      s.box([8.4 / stripes, 0.26, 0.05], [x, 1.47, 3.11], color);
    }
    // A cup on the roof says what the place is from far away.
    s.at([-0.6, 2.35, 0], TOWARDS_CAMERA, () => {
      s.lathe(
        [
          [0, 0],
          [0.62, 0],
          [0.78, 0.12],
          [0.92, 1.1],
          [0.86, 1.14],
          [0.8, 1.08],
          [0.78, 0.92],
          [0, 0.92],
        ],
        [0, 0, 0],
        "#ffffff",
        { steps: 30 },
      );
      s.cylinder(0.78, 0.02, [0, 0.93, 0], "#8a5a3c", { steps: 28, bevel: 0 });
      s.ring(0.34, 0.1, [0.98, 0.6, 0], "#ffffff", { steps: 22 });
    });
  });
  for (const [x, z] of CAFE_TABLES)
    s.at([x, 0, z], 0, () => {
      s.cylinder(0.06, 0.62, [0, 0, 0], CLAY.deep, { steps: 8, bevel: 0 });
      s.cylinder(0.26, 0.05, [0, 0, 0], CLAY.deep, { steps: 14 });
      s.cylinder(0.52, 0.08, [0, 0.6, 0], "#ffffff", { steps: 24 });
      s.cylinder(0.08, 0.12, [0.18, 0.68, 0.12], TOY.coral, {
        steps: 10,
        bevel: 0,
      });
      s.cylinder(0.08, 0.12, [-0.2, 0.68, -0.1], "#ffffff", {
        steps: 10,
        bevel: 0,
      });
      for (let seat = 0; seat < 4; seat++) {
        const angle = (seat * Math.PI) / 2;
        s.cylinder(
          0.23,
          0.42,
          [Math.sin(angle) * CAFE_STOOL, 0, Math.cos(angle) * CAFE_STOOL],
          CLAY.mid,
          { steps: 16, bevel: 0.05 },
        );
      }
    });
  roundTree(s, [4.75, 0, -0.5], 0.66);
  roundTree(s, [-4.7, 0, -4.2], 0.6);
}

const POND: OutlinePoint[] = roundedRect(4.4, 3.0, 1.45, 7).map(
  ([x, z, nx, nz]) => [x + 0.35, z + 1.0, nx, nz],
);

function park(s: Shapes) {
  s.cylinder(4.9, 0.04, [0, 0, 0], "#d5e3fa", { steps: 52, bevel: 0.02 });
  s.cylinder(4.2, 0.05, [0, 0, 0], "#dff0f2", { steps: 52, bevel: 0.02 });
  s.plate(transformOutline(POND, { grow: 0.2 }), 0.12, [0, 0, 0], CLAY.white, {
    bevel: 0.05,
  });
  s.plate(POND, 0.13, [0, 0, 0], TOY.water, { bevel: 0, glow: "#0d3c66" });
  s.cylinder(0.3, 0.2, [0.35, 0.1, 1.0], "#ffffff", { steps: 16 });

  s.at([-1.3, 0, -1.7], 0, () => {
    s.cylinder(1.35, 0.16, [0, 0, 0], CLAY.white, { steps: 8 });
    for (let index = 0; index < 6; index++) {
      const angle = (index / 6) * Math.PI * 2;
      s.cylinder(
        0.06,
        1.5,
        [Math.sin(angle) * 1.05, 0.12, Math.cos(angle) * 1.05],
        "#ffffff",
        { steps: 8, bevel: 0 },
      );
    }
    s.lathe(
      [
        [1.5, 1.58],
        [1.55, 1.68],
        [0.1, 2.5],
        [0, 2.52],
      ],
      [0, 0, 0],
      "#f2603f",
      { steps: 8 },
    );
    s.sphere(0.13, [0, 2.58, 0], TOY.gold, { steps: 10 });
  });
  pine(s, [-4.1, 0, 3.9], 0.95);
  pine(s, [-3.3, 0, 4.5], 0.7);
  pine(s, [2.2, 0, -3.9], 1.0);
  pine(s, [4.3, 0, -4.2], 0.8);
  roundTree(s, [0.4, 0, -4.1], 0.85);
  roundTree(s, [4.4, 0, 3.7], 0.95);
  roundTree(s, [-4.3, 0, -1.2], 0.8, "#bfe6d6");
  roundTree(s, [-3.6, 0, -4.0], 0.95);
  bench(s, [3.9, 0, -1.9], -1.2);
  bench(s, [-3.5, 0, 2.2], 1.9);
  for (const [x, z, size] of [
    [2.9, 2.9, 0.34],
    [2.4, 3.3, 0.24],
    [-3.0, 3.2, 0.3],
    [3.2, -0.6, 0.26],
  ])
    bush(s, [x, 0.05, z], size);
  flowerBed(s, [0.4, 0.03, 4.75], [2.2, 0.6]);
}

function house(s: Shapes, at: Triple, turn: number, door: string) {
  s.at(at, turn, () => {
    s.slab([3.3, 1.35, 2.4], [0, 0, 0], CLAY.light, { radius: 0.08 });
    // Two slopes and the triangles under them.
    for (const side of [-1, 1])
      s.box([3.65, 0.12, 1.72], [0, 1.78, side * 0.72], "#9fb2e2", {
        turn: [side * 0.58, 0, 0],
      });
    for (const side of [-1, 1])
      s.box([0.1, 1.2, 1.2], [side * 1.58, 1.32, 0], CLAY.light, {
        turn: [Math.PI / 4, 0, 0],
      });
    s.slab([0.34, 0.75, 0.34], [0.95, 1.75, -0.55], CLAY.white);
    s.box([0.6, 0.98, 0.07], [0.85, 0.5, 1.2], door);
    s.sphere(0.05, [0.68, 0.5, 1.25], TOY.gold, { steps: 6 });
    s.box([0.95, 0.62, 0.06], [-0.55, 0.74, 1.2], GLASS.warm, {
      glow: GLOW.window,
    });
    s.box([0.05, 0.62, 0.08], [-0.55, 0.74, 1.2], CLAY.white);
    for (const z of [-0.5, 0.5])
      s.box([0.06, 0.6, 0.6], [1.65, 0.76, z], GLASS.pane, {
        glow: z > 0 ? GLOW.window : undefined,
      });
    s.slab([0.9, 0.08, 0.5], [0.85, 0, 1.4], CLAY.shade);
  });
}

function homes(s: Shapes, block: number) {
  const doors = [
    [TOY.coral, TOY.blue, TOY.green, TOY.yellow],
    [TOY.purple, TOY.orange, TOY.blue, TOY.coral],
  ][block % 2];
  s.slab([9.6, 0.04, 1.1], [0, 0, 0.25], ROAD, { radius: 0.4, bevel: 0.01 });
  [
    [-2.55, -2.7],
    [2.35, -2.7],
    [-2.55, 2.35],
    [2.35, 2.35],
  ].forEach(([x, z], index) => {
    house(s, [x, 0, z], 0, doors[index]);
    bush(s, [x - 1.75, 0, z + 1.5], 0.24);
    bush(s, [x - 1.35, 0, z + 1.6], 0.18);
  });
  roundTree(s, [4.75, 0, -4.2], 0.7);
  roundTree(s, [-4.8, 0, 0.3], 0.62);
  pine(s, [4.8, 0, 2.2], 0.62);
  pine(s, [-0.1, 0, -4.7], 0.7);
}

export const CAR_COLORS = [
  "#2f9bff",
  "#ffcb3a",
  "#ffffff",
  "#f4664a",
  "#58b6f5",
] as const;

/** A small car driving along +z. `body` is left white for cars that are tinted later. */
export function drawCar(s: Shapes, body: string) {
  s.pillow([0.94, 0.46, 1.8], [0, 0.4, 0], body, { radius: 0.19, steps: 3 });
  s.pillow([0.8, 0.44, 0.98], [0, 0.74, -0.1], CLAY.navy, {
    radius: 0.17,
    steps: 3,
  });
  s.pillow([0.72, 0.09, 0.78], [0, 0.95, -0.1], body, { radius: 0.04 });
  for (const x of [-0.42, 0.42])
    for (const z of [-0.55, 0.55])
      s.cylinder(0.19, 0.16, [x + 0.08, 0.19, z], CLAY.ink, {
        steps: 12,
        bevel: 0.03,
        turn: [0, 0, Math.PI / 2],
      });
  for (const x of [-0.28, 0.28]) {
    s.box([0.18, 0.11, 0.04], [x, 0.46, 0.89], "#fff6d8", {
      glow: "#fff0c0",
    });
    s.box([0.18, 0.09, 0.04], [x, 0.47, -0.89], "#f4664a", {
      glow: "#ff4030",
    });
  }
}

export function drawBus(s: Shapes, body: string) {
  s.pillow([1.12, 1.05, 3.1], [0, 0.82, 0], body, { radius: 0.18, steps: 3 });
  s.pillow([1.16, 0.4, 2.7], [0, 0.98, 0], CLAY.navy, {
    radius: 0.08,
    glow: "#8a6a30",
  });
  s.pillow([1.0, 0.1, 2.9], [0, 1.34, 0], "#ffffff", { radius: 0.05 });
  s.pillow([0.94, 0.46, 0.06], [0, 0.98, 1.54], CLAY.navy, { radius: 0.03 });
  for (const x of [-0.5, 0.5])
    for (const z of [-0.95, 0.95])
      s.cylinder(0.25, 0.16, [x + 0.08, 0.25, z], CLAY.ink, {
        steps: 12,
        bevel: 0.03,
        turn: [0, 0, Math.PI / 2],
      });
  for (const x of [-0.36, 0.36])
    s.box([0.2, 0.12, 0.05], [x, 0.5, 1.54], "#fff6d8", { glow: "#fff0c0" });
}

function parking(s: Shapes) {
  s.slab([10.2, 0.03, 10.2], [0, 0, 0], "#e1e8fb", { radius: 1.8, bevel: 0 });
  for (const [row, z] of [-3.2, 1.7].entries()) {
    for (let bay = 0; bay <= 4; bay++)
      s.box([0.07, 0.02, 2.5], [(bay - 2) * 2.1, 0.04, z + 0.9], "#ffffff");
    for (let index = 0; index < 5; index++)
      s.cylinder(0.08, 1.9, [(index - 2) * 2.1, 0, z - 0.55], CLAY.mid, {
        steps: 8,
        bevel: 0,
      });
    s.at([0, 2.05, z - 0.1], [0.24, 0, 0], () => {
      s.pillow([9.0, 0.12, 1.9], [0, 0, 0], CLAY.white, { radius: 0.05 });
      for (let panel = 0; panel < 9; panel++)
        for (const half of [-0.45, 0.45])
          s.box(
            [0.88, 0.03, 0.8],
            [(panel - 4) * 0.98, 0.075, half],
            panel % 2 ? "#6fa3f2" : "#83b2f7",
          );
    });
    const parked = row === 0 ? [0, 1, 3] : [0, 2, 3];
    for (const bay of parked)
      s.at([(bay - 1.5) * 2.1, 0.03, z + 1.25], bay % 2 ? Math.PI : 0, () => {
        drawCar(s, CAR_COLORS[(bay + row * 2) % CAR_COLORS.length]);
      });
    for (const x of [-4.2, 0, 4.2]) {
      s.slab([0.24, 0.75, 0.2], [x, 0, z - 0.2], TOY.blue, { radius: 0.08 });
      s.sphere(0.06, [x, 0.55, z - 0.08], "#ffffff", {
        steps: 8,
        glow: "#7fd0ff",
      });
    }
  }
  roundTree(s, [4.7, 0, 4.6], 0.62);
}

const LAKE: OutlinePoint[] = roundedRect(8.0, 5.0, 2.4, 9).map(
  ([x, z, nx, nz]) => [x + 0.35 * Math.sin(z * 1.3), z + 1.75, nx, nz],
);

function umbrella(s: Shapes, at: Triple, color: string) {
  s.at(at, [0.08, 0.4, 0.1], () => {
    s.cylinder(0.045, 1.95, [0, 0, 0], "#ffffff", { steps: 6, bevel: 0 });
    s.lathe(
      [
        [1.12, 1.58],
        [0.75, 1.86],
        [0.35, 2.02],
        [0, 2.07],
      ],
      [0, 0, 0],
      color,
      { steps: 16 },
    );
  });
}

function lounger(s: Shapes, at: Triple, turn: number) {
  s.at(at, turn, () => {
    s.slab([0.66, 0.3, 1.0], [0, 0, 0.1], "#ffffff", { radius: 0.1 });
    s.pillow([0.66, 0.7, 0.12], [0, 0.55, -0.42], "#ffffff", {
      radius: 0.05,
      turn: [-0.5, 0, 0],
    });
  });
}

function lake(s: Shapes) {
  s.plate(transformOutline(LAKE, { grow: 0.42 }), 0.05, [0, 0, 0], "#f6ead0", {
    bevel: 0.02,
  });
  s.plate(transformOutline(LAKE, { grow: 0.06 }), 0.065, [0, 0, 0], "#ffffff", {
    bevel: 0,
  });
  s.plate(LAKE, 0.075, [0, 0, 0], TOY.water, {
    bevel: 0,
    glow: "#0d3c66",
  });
  s.plate(
    transformOutline(LAKE, { grow: -0.95 }),
    0.085,
    [0, 0, 0],
    "#5cbdea",
    { bevel: 0, glow: "#0b3358" },
  );
  s.at([1.0, 0.1, 2.1], 0.5, () => {
    s.pillow([0.86, 0.16, 1.4], [0, 0.04, 0], TOY.coral, { radius: 0.08 });
    s.pillow([0.6, 0.1, 0.36], [0, 0.14, -0.42], "#ffffff", { radius: 0.05 });
  });
  s.ring(0.34, 0.12, [-2.0, 0.14, 2.7], TOY.yellow, {
    steps: 20,
    turn: [Math.PI / 2, 0, 0],
  });
  umbrella(s, [-4.3, 0, -2.0], "#f2603f");
  umbrella(s, [-1.7, 0, -4.35], TOY.yellow);
  umbrella(s, [1.1, 0, -4.5], "#4fc3a6");
  lounger(s, [-3.7, 0, -1.4], 0.8);
  lounger(s, [-1.1, 0, -3.7], 0.6);
  lounger(s, [1.6, 0, -4.0], 0.4);
  roundTree(s, [4.4, 0, -4.1], 0.85);
  pine(s, [-4.4, 0, -4.4], 0.75);
  bush(s, [4.4, 0, -2.9], 0.3);
  bush(s, [-4.7, 0, 0.6], 0.26);
}

function hazardFence(s: Shapes) {
  const outline = roundedRect(9.7, 9.7, 1.6, 4);
  outline.forEach(([x, z], index) => {
    const [nextX, nextZ] = outline[(index + 1) % outline.length];
    const length = Math.hypot(nextX - x, nextZ - z);
    const parts = Math.max(1, Math.round(length / 0.62));
    const turn = Math.atan2(-(nextZ - z), nextX - x);
    for (let part = 0; part < parts; part++) {
      const share = (part + 0.5) / parts;
      s.box(
        [length / parts, 0.34, 0.08],
        [x + (nextX - x) * share, 0.3, z + (nextZ - z) * share],
        part % 2 ? TOY.yellow : "#ffffff",
        { turn: [0, turn, 0] },
      );
    }
  });
}

/** The district that opens when the company has fifty people. */
export function buildingSiteGeometry() {
  const s = new Shapes();
  hazardFence(s);
  s.slab([5.6, 0.14, 5.6], [-0.3, 0, -0.3], CLAY.shade, { radius: 0.2 });
  for (const [floor, y] of [0, 1.45].entries()) {
    const size = floor === 0 ? 4.4 : 3.2;
    for (const x of [-1, 0, 1])
      for (const z of [-1, 0, 1])
        s.box(
          [0.2, 1.45, 0.2],
          [-0.3 + (x * size) / 2.3, 0.14 + y + 0.7, -0.3 + (z * size) / 2.3],
          CLAY.mid,
        );
    s.slab([size, 0.2, size], [-0.3, 0.14 + y + 1.4, -0.3], CLAY.white, {
      radius: 0.1,
    });
  }
  for (const [x, z, color] of [
    [3.1, 3.4, TOY.coral],
    [3.7, 2.4, TOY.blue],
    [2.6, 4.0, TOY.yellow],
  ] as const)
    s.slab([0.9, 0.5, 0.7], [x, 0, z], color, { radius: 0.05 });
  s.lathe(
    [
      [1.0, 0],
      [0.5, 0.42],
      [0, 0.6],
    ],
    [3.3, 0, -3.4],
    "#f0dfb8",
    { steps: 14 },
  );

  const crane = "#f2b13a";
  s.at([-3.3, 0, 3.3], 0, () => {
    s.slab([1.3, 0.3, 1.3], [0, 0, 0], CLAY.mid);
    for (const x of [-0.22, 0.22])
      for (const z of [-0.22, 0.22])
        s.box([0.08, 8.2, 0.08], [x, 4.2, z], crane);
    for (let step = 0; step < 11; step++) {
      const y = 0.7 + step * 0.72;
      const tilt = step % 2 ? 0.95 : -0.95;
      s.box([0.05, 0.86, 0.05], [0, y, 0.22], crane, { turn: [0, 0, tilt] });
      s.box([0.05, 0.86, 0.05], [0.22, y, 0], crane, { turn: [tilt, 0, 0] });
    }
    s.slab([0.8, 0.75, 0.8], [0, 7.6, 0], "#ffffff", { radius: 0.12 });
    s.at([0, 8.45, 0], Math.PI * 0.75, () => {
      for (const x of [-0.18, 0.18])
        s.box([0.08, 0.08, 8.6], [x, 0, 2.4], crane);
      s.box([0.07, 0.07, 7.4], [0, 0.42, 2.7], crane);
      for (let step = 0; step < 11; step++)
        s.box([0.05, 0.05, 0.8], [0, 0.21, -0.6 + step * 0.66], crane, {
          turn: [step % 2 ? 0.66 : -0.66, 0, 0],
        });
      s.slab([0.8, 0.7, 0.9], [0, -0.5, -1.5], CLAY.deep, { radius: 0.08 });
      s.box([0.025, 3.1, 0.025], [0, -1.55, 5.2], CLAY.slate);
      s.pillow([0.95, 0.2, 0.95], [0, -3.2, 5.2], TOY.coral, { radius: 0.05 });
    });
  });
  return s.build();
}

export const WHEEL = { height: 4.6, radius: 3.5, cabins: 10 } as const;

export function newDistrictGeometry() {
  const s = new Shapes();
  s.cylinder(4.7, 0.05, [0, 0, 0], CLAY.light, { steps: 48, bevel: 0.02 });
  s.at([-0.6, 0, -0.6], TOWARDS_CAMERA, () => {
    s.slab([4.6, 0.3, 2.4], [0, 0, 0], CLAY.white, { radius: 0.4 });
    for (const z of [-0.85, 0.85])
      for (const side of [-1, 1]) {
        const lean = Math.atan2(1.7, WHEEL.height);
        s.pillow(
          [0.24, Math.hypot(1.7, WHEEL.height), 0.24],
          [side * 0.85, WHEEL.height / 2 + 0.2, z],
          TOY.blue,
          { radius: 0.08, turn: [0, 0, side * lean] },
        );
      }
    s.cylinder(0.26, 2.1, [0, WHEEL.height + 0.2, -1.05], TOY.gold, {
      turn: [Math.PI / 2, 0, 0],
    });
  });
  for (const [x, z, color] of [
    [3.7, 1.0, TOY.coral],
    [1.2, 4.0, TOY.yellow],
  ] as const) {
    s.slab([1.5, 1.1, 1.2], [x, 0, z], "#ffffff", { radius: 0.1 });
    s.box([1.1, 0.5, 0.05], [x, 0.7, z + 0.6], GLASS.warm, {
      glow: GLOW.window,
    });
    s.box([0.05, 0.5, 0.8], [x + 0.75, 0.7, z], GLASS.warm, {
      glow: GLOW.window,
    });
    s.cone(1.15, 0.8, [x, 1.1, z], color, { steps: 4, turn: [0, 0, 0] });
  }
  flowerBed(s, [3.7, 0, 3.7], [1.5, 1.5]);
  roundTree(s, [-4.1, 0, 3.6], 0.9, TOY.leaf);
  roundTree(s, [3.9, 0, -3.8], 0.9, TOY.leaf);
  pine(s, [-3.2, 0, 4.4], 0.8, TOY.green);
  bench(s, [-1.4, 0, 4.3], Math.PI);
  return s.build();
}

/** The turning part of the Ferris wheel; its cabins hang on their own. */
export function wheelGeometry() {
  const s = new Shapes();
  for (const z of [-0.45, 0.45]) {
    s.ring(WHEEL.radius, 0.09, [0, 0, z], "#ffffff", { steps: 56 });
    s.ring(WHEEL.radius * 0.55, 0.05, [0, 0, z], "#cfe0fa", { steps: 40 });
    for (let index = 0; index < WHEEL.cabins; index++) {
      const angle = (index / WHEEL.cabins) * Math.PI * 2;
      s.box(
        [0.07, WHEEL.radius, 0.05],
        [
          (Math.sin(angle) * WHEEL.radius) / 2,
          (Math.cos(angle) * WHEEL.radius) / 2,
          z,
        ],
        "#ffffff",
        { turn: [0, 0, -angle] },
      );
      s.sphere(
        0.1,
        [Math.sin(angle) * WHEEL.radius, Math.cos(angle) * WHEEL.radius, z],
        TOY.yellow,
        { steps: 8, glow: "#ffd25a" },
      );
    }
  }
  return s.build();
}

export function cabinGeometry() {
  const s = new Shapes();
  s.pillow([0.95, 0.5, 0.85], [0, -0.62, 0], "#ffffff", { radius: 0.16 });
  s.pillow([0.98, 0.16, 0.88], [0, -0.03, 0], "#ffffff", { radius: 0.07 });
  for (const x of [-0.38, 0.38])
    s.box([0.07, 0.4, 0.07], [x, -0.26, 0.3], "#ffffff");
  s.box([0.8, 0.36, 0.66], [0, -0.26, 0], "#dfe9ff", { glow: GLOW.window });
  return s.build();
}

/** Golden arch behind the monument for a record year. */
export function goldenArchGeometry() {
  const s = new Shapes();
  s.at([-2.95, 0, -2.95], TOWARDS_CAMERA, () => {
    const arch = (width: number, height: number) =>
      new CatmullRomCurve3(
        Array.from({ length: 15 }, (_, step) => {
          const angle = Math.PI - (step / 14) * Math.PI;
          return new Vector3(
            Math.cos(angle) * width,
            Math.sin(angle) * height,
            0,
          );
        }),
      );
    s.tube(arch(2.65, 5.4), 0.27, TOY.gold, { steps: 48, glow: "#6b4308" });
    s.tube(arch(2.2, 4.85), 0.09, "#ffe19a", { steps: 48, glow: "#c99a3a" });
    for (const side of [-1, 1]) {
      s.slab([1.1, 0.55, 1.0], [side * 2.55, 0, 0], CLAY.white, {
        radius: 0.15,
      });
      s.slab([0.95, 0.14, 0.85], [side * 2.55, 0.55, 0], TOY.gold, {
        radius: 0.12,
      });
    }
    s.at([0, 5.5, 0.05], 0, () => {
      s.cylinder(0.72, 0.24, [0, 0, -0.1], "#ffffff", {
        turn: [Math.PI / 2, 0, 0],
        steps: 30,
      });
      star(s, [0, 0, 0.16], 0.5, TOY.gold);
    });
  });
  return s.build();
}

/** Five points made of thin boxes. */
function star(s: Shapes, at: Triple, size: number, color: string) {
  for (let index = 0; index < 5; index++) {
    const angle = (index / 5) * Math.PI * 2;
    s.at(at, [0, 0, -angle], () => {
      s.cone(size * 0.36, size, [0, 0, 0], color, {
        steps: 4,
        scale: [1, 1, 0.34],
        glow: "#7a4f0a",
      });
    });
  }
}

/** A stage on the left of the square and lights over it, for team spirit. */
export function partyGeometry() {
  const s = new Shapes();
  s.at([-4.5, 0, 0.95], Math.PI / 2, () => {
    s.slab([3.3, 0.42, 1.5], [0, 0, 0], "#ffffff", { radius: 0.2 });
    s.slab([3.05, 0.05, 1.25], [0, 0.41, 0], TOY.purple, {
      radius: 0.15,
      bevel: 0.01,
    });
    s.pillow([3.05, 1.9, 0.14], [0, 1.5, -0.6], CLAY.navy, { radius: 0.05 });
    for (const [index, color] of [
      TOY.coral,
      TOY.yellow,
      TOY.blue,
      TOY.green,
      TOY.pink,
    ].entries())
      s.box([0.36, 0.36, 0.05], [(index - 2) * 0.58, 1.65, -0.51], color, {
        glow: color,
        turn: [0, 0, Math.PI / 4],
      });
    for (const side of [-1, 1]) {
      s.slab([0.45, 1.2, 0.42], [side * 1.28, 0.45, 0.1], CLAY.ink, {
        radius: 0.06,
      });
      for (const y of [0.8, 1.25])
        s.cylinder(0.15, 0.04, [side * 1.28, y, 0.32], CLAY.slate, {
          turn: [Math.PI / 2, 0, 0],
          steps: 16,
        });
    }
    s.cylinder(0.03, 0.95, [0, 0.45, 0.35], CLAY.ink, { steps: 6, bevel: 0 });
    s.sphere(0.09, [0, 1.45, 0.35], TOY.gold, { steps: 10 });
  });
  const masts: Triple[] = [
    [-4.9, 3.1, -1.9],
    [-2.2, 3.1, 5.0],
    [5.0, 3.1, 2.7],
    [1.6, 3.1, -5.0],
  ];
  for (const [x, y, z] of masts)
    s.cylinder(0.06, y, [x, 0, z], CLAY.mid, { steps: 8, bevel: 0 });
  for (let index = 0; index < masts.length; index++)
    lightString(s, masts[index], masts[(index + 1) % masts.length], {
      sag: 0.9,
      bulbs: 17,
    });
  return s.build();
}

/** The places that are always the same, in one geometry. */
export function placesGeometry() {
  const s = new Shapes();
  const draw = (cells: readonly Cell[], place: (index: number) => void) => {
    cells.forEach((cell, index) => {
      const { x, z } = cellCenter(cell);
      s.at([x, PLOT_HEIGHT, z], 0, () => place(index));
    });
  };
  draw(PLACE_CELLS.square, () => square(s));
  draw(PLACE_CELLS.cafe, () => cafe(s));
  draw(PLACE_CELLS.park, () => park(s));
  draw(PLACE_CELLS.homes, (index) => homes(s, index));
  draw(PLACE_CELLS.parking, () => parking(s));
  draw(PLACE_CELLS.lake, () => lake(s));
  return s.build();
}

export function cloudGeometry() {
  const s = new Shapes();
  const random = seededRandom(3);
  for (let index = 0; index < 6; index++)
    s.sphere(
      0.8 + random() * 0.6,
      [(index - 2.5) * 0.85, random() * 0.35, (random() - 0.5) * 0.9],
      "#ffffff",
      { steps: 14, glow: "#1c2f66" },
    );
  return s.build();
}

export function balloonGeometry() {
  const s = new Shapes();
  const gores = 12;
  const profile: [number, number][] = [
    [0.4, 0],
    [1.15, 0.75],
    [1.75, 1.7],
    [1.9, 2.5],
    [1.6, 3.4],
    [0.9, 4.05],
    [0, 4.25],
  ];
  s.lathe(profile, [0, 1.5, 0], "#ffffff", { steps: 36, glow: "#3c5cb0" });
  for (let index = 0; index < gores; index += 1) {
    if (index % 2) continue;
    const angle = (index / gores) * Math.PI * 2;
    const curve = new CatmullRomCurve3(
      profile
        .slice(0, -1)
        .map(
          ([radius, height]) =>
            new Vector3(
              Math.sin(angle) * (radius - 0.1),
              height + 1.5,
              Math.cos(angle) * (radius - 0.1),
            ),
        ),
    );
    s.tube(curve, 0.26, index % 4 ? TOY.coral : TOY.blue, { steps: 20 });
  }
  s.pillow([0.8, 0.6, 0.8], [0, 0.3, 0], TOY.wood, { radius: 0.1 });
  for (const x of [-0.3, 0.3])
    for (const z of [-0.3, 0.3])
      s.box([0.03, 1.1, 0.03], [x, 1.1, z], CLAY.deep);
  return s.build();
}
