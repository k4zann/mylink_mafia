import { ExtrudeGeometry, Shape } from "three";
import { AISLE } from "../layout";
import {
  alongOutline,
  alongSides,
  circle,
  type OutlinePoint,
  roundedRect,
  transformOutline,
} from "./geometry";
import { pine, roundTree } from "./nature";
import { CLAY, GLASS, GLOW, TOY, teamAccent } from "./palette";
import { seededRandom } from "./random";
import { Shapes, type Triple } from "./shapes";

/** The camera never turns, so walls that face away from it need no windows. */
const isSeen = (nx: number, nz: number) => nx + nz > -0.3;

const TOWARDS_CAMERA = Math.PI / 4;

type Random = () => number;

/** One window: warm, dark or blue by day, and mostly lit at night. */
function windowPane(
  s: Shapes,
  at: Triple,
  size: Triple,
  turn: number,
  random: Random,
) {
  const kind = random();
  const lit = random();
  const color = kind < 0.2 ? GLASS.warm : kind < 0.4 ? GLASS.dark : GLASS.blue;
  const glow =
    kind < 0.2 || lit < 0.55 ? GLOW.window : lit < 0.7 ? GLOW.dim : undefined;
  s.box(size, at, color, { turn: [0, turn, 0], glow });
}

type Floors = {
  count: number;
  outline: (floor: number) => OutlinePoint[];
  from?: number;
  band?: number;
  slab?: number;
  columns?: boolean;
  /** Square buildings have no windows around their corners. */
  square?: boolean;
  random: Random;
};

/** Thick white floors with a strip of windows between them. Returns the roof's height. */
function floors(
  s: Shapes,
  {
    count,
    outline,
    from = 0,
    band = 0.78,
    slab = 0.5,
    columns = true,
    square = false,
    random,
  }: Floors,
): number {
  const along = square ? alongSides : alongOutline;
  let y = from;
  for (let floor = 0; floor < count; floor++) {
    const edge = outline(floor);
    const wall = transformOutline(edge, { grow: -0.42 });
    s.plate(wall, band, [0, y, 0], CLAY.mid, { bevel: 0 });
    for (const [x, z, nx, nz] of along(wall, 0.98))
      if (isSeen(nx, nz))
        windowPane(
          s,
          [x, y + band / 2, z],
          [0.86, band * 0.86, 0.06],
          Math.atan2(nx, nz),
          random,
        );
    if (columns)
      for (const [x, z, nx, nz] of along(
        transformOutline(edge, { grow: -0.2 }),
        1.96,
      ))
        if (isSeen(nx, nz))
          s.box([0.13, band, 0.13], [x, y + band / 2, z], CLAY.deep, {
            turn: [0, Math.atan2(nx, nz), 0],
          });
    s.plate(edge, slab, [0, y + band, 0], CLAY.white, { bevel: 0.1 });
    y += band + slab;
  }
  const roof = outline(count - 1);
  s.plate(transformOutline(roof, { grow: -0.28 }), 0.05, [0, y, 0], CLAY.mid, {
    bevel: 0,
  });
  s.plate(
    transformOutline(roof, { grow: -0.32 }),
    0.08,
    [0, y, 0],
    CLAY.light,
    {
      bevel: 0.02,
    },
  );
  return y + 0.08;
}

/** A porch with a glass door and an awning in the team's colour. */
function entrance(s: Shapes, accent: string, wall: number) {
  s.at([wall, 0, AISLE], Math.PI / 2, () => {
    s.slab([1.75, 1.42, 1.5], [0, 0, -0.35], CLAY.white, { radius: 0.12 });
    s.box([1.3, 1.16, 0.05], [0, 0.6, 0.4], GLASS.warm, { glow: GLOW.window });
    for (const x of [-0.68, 0, 0.68])
      s.box([0.07, 1.2, 0.08], [x, 0.6, 0.42], CLAY.deep);
    s.slab([2.05, 0.16, 1.35], [0, 1.42, 0.2], accent, {
      radius: 0.16,
      bevel: 0.06,
    });
    s.slab([1.9, 0.07, 0.8], [0, 0, 0.8], CLAY.shade, { radius: 0.1 });
  });
}

const SHIELD = (() => {
  const shape = new Shape();
  shape.moveTo(0, -1);
  shape.bezierCurveTo(0.55, -0.72, 0.82, -0.25, 0.82, 0.62);
  shape.bezierCurveTo(0.45, 0.62, 0.2, 0.74, 0, 0.95);
  shape.bezierCurveTo(-0.2, 0.74, -0.45, 0.62, -0.82, 0.62);
  shape.bezierCurveTo(-0.82, -0.25, -0.55, -0.72, 0, -1);
  return new ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelSize: 0.07,
    bevelThickness: 0.07,
    bevelSegments: 2,
    curveSegments: 10,
  });
})();

function coin(s: Shapes, at: Triple, radius: number, height: number) {
  s.cylinder(radius, height, at, TOY.gold, { steps: 28, bevel: 0.04 });
  s.cylinder(radius * 0.74, 0.02, [at[0], at[1] + height, at[2]], "#ffd873", {
    steps: 24,
    bevel: 0,
  });
}

function pawn(s: Shapes, at: Triple, size: number, color: string) {
  s.lathe(
    [
      [0, 0],
      [0.52, 0],
      [0.55, 0.08],
      [0.5, 0.18],
      [0.32, 0.34],
      [0.23, 0.62],
      [0.22, 0.8],
      [0.33, 0.86],
      [0.3, 0.94],
      [0, 0.98],
    ],
    at,
    color,
    { scale: [size, size, size], steps: 22 },
  );
  s.sphere(0.36, [at[0], at[1] + 1.2 * size, at[2]], color, {
    scale: [size, size, size],
    steps: 18,
  });
}

/** What stands on the roof tells teams apart from far away. */
const EMBLEMS: Record<string, (s: Shapes, y: number) => void> = {
  mydocs(s, y) {
    s.at([0, y + 1.1, 0], [-0.3, TOWARDS_CAMERA, 0], () => {
      s.pillow([1.7, 2.1, 0.2], [0, 0, 0], "#ffffff", { radius: 0.09 });
      s.box([0.62, 0.62, 0.04], [-0.38, 0.52, 0.1], TOY.blue);
      s.box([0.5, 0.12, 0.04], [0.42, 0.72, 0.1], "#8fc3fa");
      s.box([0.5, 0.12, 0.04], [0.42, 0.42, 0.1], "#8fc3fa");
      for (const [index, width] of [1.34, 1.34].entries())
        s.box(
          [width, 0.12, 0.04],
          [(width - 1.34) / 2, 0.0 - index * 0.3, 0.1],
          "#a9bfe8",
        );
      s.box([0.62, 0.2, 0.05], [0.34, -0.72, 0.1], TOY.green);
    });
  },
  accounting(s, y) {
    for (let index = 0; index < 4; index++)
      coin(s, [0.05 * (index % 2), y + index * 0.3, 0], 0.98, 0.28);
    s.at([1.25, y + 0.48, 0.75], [0.35, TOWARDS_CAMERA, 0], () => {
      s.cylinder(0.52, 0.16, [0, 0, 0], TOY.gold, {
        turn: [Math.PI / 2, 0, 0],
        steps: 24,
      });
    });
  },
  security(s, y) {
    s.at([0, y + 1.2, 0], [-0.25, TOWARDS_CAMERA, 0], () => {
      s.add(SHIELD, [0, 0, -0.1], teamAccent("security"), {
        scale: [1.12, 1.12, 1],
      });
      s.add(SHIELD, [0, 0, 0.05], "#ffffff", { scale: [0.8, 0.8, 0.9] });
      s.box([0.2, 0.5, 0.06], [-0.22, -0.12, 0.3], teamAccent("security"), {
        turn: [0, 0, 0.8],
      });
      s.box([0.2, 0.86, 0.06], [0.17, 0.04, 0.3], teamAccent("security"), {
        turn: [0, 0, -0.62],
      });
    });
  },
  myteam(s, y) {
    pawn(s, [-0.75, y, 0.75], 0.8, "#ffffff");
    pawn(s, [0.75, y, -0.75], 0.8, "#ffffff");
    pawn(s, [0.25, y, 0.25], 1.12, teamAccent("myteam"));
  },
  hr(s, y) {
    pine(s, [-0.35, y, -0.45], 1.08, "#43bd74");
    pine(s, [0.7, y, 0.45], 0.78, "#5fd08d");
    pine(s, [-0.55, y, 1.0], 0.6, "#7bdda3");
  },
  leads(s, y) {
    s.at([0, y, 0], TOWARDS_CAMERA, () => {
      for (const [index, height] of [0.75, 1.25, 1.85].entries())
        s.slab(
          [0.52, height, 0.52],
          [(index - 1) * 0.68, 0, 0],
          ["#f79aa2", "#ef6f7c", teamAccent("leads")][index],
          { radius: 0.12, bevel: 0.08 },
        );
    });
  },
  mytime(s, y) {
    s.at([0, y + 0.62, 0], [-0.95, TOWARDS_CAMERA, 0], () => {
      s.cylinder(1.12, 0.2, [0, 0, -0.1], "#ffffff", {
        turn: [Math.PI / 2, 0, 0],
        steps: 36,
      });
      s.ring(1.18, 0.2, [0, 0, 0], teamAccent("mytime"));
      s.pillow([0.15, 0.74, 0.1], [0, 0.27, 0.16], CLAY.navy, { radius: 0.05 });
      s.pillow([0.52, 0.15, 0.1], [0.2, 0, 0.16], CLAY.navy, { radius: 0.05 });
    });
  },
  myhunt(s, y) {
    s.at([-0.15, y + 0.6, -0.15], [-0.95, TOWARDS_CAMERA, 0], () => {
      s.cylinder(0.94, 0.08, [0, 0, 0], "#bfe0fb", {
        turn: [Math.PI / 2, 0, 0],
        steps: 36,
      });
      s.ring(0.98, 0.2, [0, 0, 0], teamAccent("myhunt"));
      s.pillow([0.95, 0.32, 0.32], [1.32, -0.95, 0], CLAY.navy, {
        radius: 0.14,
        turn: [0, 0, -0.62],
      });
    });
  },
};

/** Draws the walls and gives the height of the roof and where the door is. */
type Body = (
  s: Shapes,
  level: number,
  random: Random,
) => { roof: number; wall: number };

/** A smooth office block with single windows, drawn floor by floor. */
function tower(
  s: Shapes,
  [width, , depth]: Triple,
  count: number,
  random: Random,
) {
  const storey = 1.22;
  const height = count * storey + 0.3;
  s.slab([width, height, depth], [0, 0, 0], CLAY.white, {
    radius: 0.22,
    bevel: 0.08,
  });
  for (let floor = 0; floor < count; floor++) {
    const y = 0.72 + floor * storey;
    for (const [length, turn, reach] of [
      [width, 0, depth / 2],
      [depth, Math.PI / 2, width / 2],
    ]) {
      const bays = Math.floor((length - 0.3) / 1.02);
      for (let bay = 0; bay < bays; bay++) {
        const along = (bay - (bays - 1) / 2) * 1.02;
        const x = turn === 0 ? along : reach;
        const z = turn === 0 ? reach : along;
        s.box([0.8, 0.78, 0.06], [x, y, z], CLAY.shade, { turn: [0, turn, 0] });
        windowPane(s, [x, y, z], [0.64, 0.62, 0.12], turn, random);
      }
    }
  }
  s.slab([width - 0.5, 0.05, depth - 0.5], [0, height, 0], CLAY.mid, {
    radius: 0.15,
    bevel: 0,
  });
  s.slab([width - 0.6, 0.08, depth - 0.6], [0, height, 0], CLAY.light, {
    radius: 0.12,
    bevel: 0.02,
  });
  return height + 0.08;
}

const BODIES: Record<string, Body> = {
  mydocs(s, level, random) {
    let roof = 0;
    s.at([1.2, 0, 0.9], 0, () => {
      tower(s, [3.9, 0, 4.4], 1 + level, random);
    });
    s.at([-0.9, 0, -0.8], 0, () => {
      roof = tower(s, [4.4, 0, 4.4], 3 + level, random);
    });
    const wing = (1 + level) * 1.22 + 0.38;
    roundTree(s, [2.3, wing, 2.1], 0.42);
    pine(s, [2.4, wing, 0.9], 0.36);
    return { roof, wall: 3.15 };
  },
  accounting(s, level, random) {
    const height = 2.3 + level * 0.95;
    s.slab([7.2, 0.2, 7.2], [0, 0, 0], CLAY.light, { radius: 0.3 });
    s.slab([6.8, 0.2, 6.8], [0, 0.2, 0], CLAY.white, { radius: 0.25 });
    s.slab([5.2, height, 5.2], [0, 0.4, 0], CLAY.deep, { bevel: 0 });
    for (const [length, turn] of [
      [5.2, 0],
      [5.2, Math.PI / 2],
    ])
      for (let bay = 0; bay < 5; bay++)
        for (let row = 0; row < Math.round(height / 1.25); row++) {
          const along = (bay - 2) * 1.02;
          const y = 1.05 + row * 1.22;
          windowPane(
            s,
            turn === 0 ? [along, y, length / 2] : [length / 2, y, along],
            [0.62, 0.9, 0.06],
            turn,
            random,
          );
        }
    for (let index = 0; index < 7; index++) {
      const along = (index - 3) * 1.02;
      for (const [x, z] of [
        [along, 3.08],
        [3.08, along],
        [along, -3.08],
        [-3.08, along],
      ]) {
        s.cylinder(0.25, height, [x, 0.4, z], CLAY.white, {
          steps: 14,
          bevel: 0,
        });
        s.slab([0.62, 0.16, 0.62], [x, 0.4, z], CLAY.white);
        s.slab([0.62, 0.16, 0.62], [x, 0.24 + height, z], CLAY.white);
      }
    }
    s.slab([6.9, 0.32, 6.9], [0, 0.4 + height, 0], CLAY.light, {
      radius: 0.12,
    });
    s.slab([7.2, 0.4, 7.2], [0, 0.72 + height, 0], CLAY.white, {
      radius: 0.18,
      bevel: 0.1,
    });
    s.slab([5.6, 0.35, 5.6], [0, 1.12 + height, 0], CLAY.white, {
      radius: 0.18,
      bevel: 0.1,
    });
    return { roof: 1.47 + height, wall: 3.7 };
  },
  security(s, level, random) {
    const roof = floors(s, {
      count: 1 + Math.ceil(level / 2),
      outline: (floor) => circle(3.4 - floor * 0.22, 44),
      band: 0.72,
      slab: 0.56,
      random,
    });
    const radius = 2.35;
    const dome: [number, number][] = Array.from({ length: 10 }, (_, step) => {
      const angle = (step / 9) * (Math.PI / 2);
      return [
        Math.max(0.001, Math.cos(angle) * radius),
        Math.sin(angle) * (1.15 + level * 0.15),
      ];
    });
    s.cylinder(2.62, 0.22, [0, roof - 0.05, 0], CLAY.white, {
      steps: 40,
      bevel: 0.08,
    });
    s.lathe(dome, [0, roof + 0.15, 0], CLAY.light, { steps: 40 });
    return { roof: roof + 1.1 + level * 0.15, wall: 3.05 };
  },
  myteam(s, level, random) {
    const roof = floors(s, {
      count: 1 + level,
      outline: (floor) => {
        const shift = floor % 2 ? 0.22 : -0.22;
        return roundedRect(6.3, 6.3, 0.46, 4).map(([x, z, nx, nz]) => [
          x + shift,
          z - shift,
          nx,
          nz,
        ]);
      },
      square: true,
      random,
    });
    s.at([level % 2 ? -0.22 : 0.22, 0, level % 2 ? 0.22 : -0.22], 0, () => {
      pine(s, [-2, roof, -1.9], 0.5);
      roundTree(s, [-2.1, roof, 0.2], 0.42);
    });
    return { roof, wall: 3.0 };
  },
  hr(s, level, random) {
    const roof = floors(s, {
      count: 2 + level,
      outline: (floor) =>
        transformOutline(
          roundedRect(6.2 - floor * 0.18, 6.2 - floor * 0.18, 1.5, 6),
          { turn: floor % 2 ? 0.14 : -0.1 },
        ),
      band: 0.7,
      slab: 0.44,
      random,
    });
    return { roof, wall: 3.0 };
  },
  leads(s, level, random) {
    const count = 2 + level;
    const roof = floors(s, {
      count,
      outline: (floor) => {
        const size = 6.7 - floor * (3.1 / count);
        return roundedRect(size, size, 0.46, 4);
      },
      square: true,
      band: 0.68,
      slab: 0.42,
      random,
    });
    return { roof, wall: 3.15 };
  },
  mytime(s, level, random) {
    const roof = floors(s, {
      count: 2 + level,
      outline: (floor) =>
        transformOutline(roundedRect(5.9, 5.9, 2.2, 8), {
          turn: floor * 0.24,
        }),
      band: 0.62,
      slab: 0.46,
      columns: false,
      random,
    });
    return { roof, wall: 2.95 };
  },
  myhunt(s, level, random) {
    const roof = floors(s, {
      count: 1 + level,
      outline: (floor) => circle(floor % 2 ? 3.05 : 3.35, 44),
      band: 0.86,
      slab: 0.58,
      random,
    });
    pine(s, [-1.5, roof, -1.2], 0.36);
    return { roof, wall: 3.05 };
  },
};

const TOP_LEVEL = 4;

/** The closed building of a team. `roof` is where its label stands, over the emblem. */
export function buildingGeometry(key: string, level: number) {
  const s = new Shapes();
  const seed = [...key].reduce((sum, letter) => sum + letter.charCodeAt(0), 7);
  const { roof, wall } = BODIES[key](s, level, seededRandom(seed));
  EMBLEMS[key](s, roof);
  entrance(s, teamAccent(key), wall);
  if (level >= TOP_LEVEL) flags(s, teamAccent(key), wall);
  return { geometry: s.build(), roof: roof + 2.6 };
}

/** The best offices have a pair of flags and a golden step at the door. */
function flags(s: Shapes, accent: string, wall: number) {
  for (const side of [-1, 1]) {
    const z = AISLE + side * 1.45;
    s.cylinder(0.05, 3, [wall + 1.35, 0, z], CLAY.white, {
      steps: 8,
      bevel: 0,
    });
    s.sphere(0.11, [wall + 1.35, 3.05, z], TOY.gold, { steps: 10 });
    s.pillow([0.06, 0.62, 0.95], [wall + 1.35, 2.6, z + 0.5], accent, {
      radius: 0.03,
    });
  }
  s.slab([0.9, 0.09, 2.1], [wall + 1.0, 0, AISLE], TOY.gold, { radius: 0.1 });
}
