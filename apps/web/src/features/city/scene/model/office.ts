import { shade } from "../../avatar-colors";
import {
  AISLE,
  BAR,
  BAR_STOOLS,
  DESK_Z,
  DESKS,
  MEETING,
  OFFICE,
  POUF,
} from "../layout";
import { pine, roundTree } from "./nature";
import { CLAY, GLASS, GLOW, TOY, teamAccent } from "./palette";
import { Shapes, type Triple } from "./shapes";

const WALL = 0.16;
const HIGH = 2.05;
const LOW = 0.42;
const INNER = OFFICE - WALL;
const FLOOR = 0.07;

/** A straight wall with a pale top, from one point to another along one axis. */
function wall(s: Shapes, [x, z]: [number, number], size: Triple) {
  s.slab(size, [x, 0, z], CLAY.white, {
    radius: 0.05,
    bevel: 0.03,
    steps: 1,
    glow: "#3b3444",
  });
}

function walls(s: Shapes) {
  s.slab([OFFICE * 2, FLOOR, OFFICE * 2], [0, 0, 0], "#eef2fd", {
    radius: 0.08,
    bevel: 0,
    glow: "#5a4c56",
  });
  const full = OFFICE * 2;
  const edge = OFFICE - WALL / 2;
  wall(s, [-edge, 0], [WALL, HIGH, full]);
  wall(s, [0, -edge], [full, HIGH, WALL]);
  wall(s, [0, edge], [full, LOW, WALL]);
  // The door is a gap in the low wall on the right.
  const doorFrom = AISLE - 0.7;
  const doorTo = AISLE + 0.7;
  wall(s, [edge, (doorFrom - OFFICE) / 2], [WALL, LOW, doorFrom + OFFICE]);
  wall(s, [edge, (doorTo + OFFICE) / 2], [WALL, LOW, OFFICE - doorTo]);

  for (const [z, color, glow] of [
    [2.6, GLASS.warm, GLOW.window],
    [1.15, GLASS.pane, undefined],
    [-0.75, GLASS.warm, GLOW.window],
    [-2.4, GLASS.pane, undefined],
  ] as const) {
    s.box([0.05, 1.0, 1.08], [-INNER + 0.01, 1.22, z], CLAY.shade);
    s.box([0.06, 0.88, 0.96], [-INNER + 0.02, 1.22, z], color, { glow });
  }
}

/** The team's coloured wall with its notes, and the screen of the meeting corner. */
function farWall(s: Shapes, accent: string) {
  const dark = shade(accent, -0.45);
  s.box([3.0, 1.5, 0.06], [-1.75, 1.18, -INNER + 0.02], dark);
  const notes = ["#cfe0fa", "#f6e4a4", "#cfe0fa", "#a9cdf2", "#f6e4a4"];
  for (let index = 0; index < 10; index++)
    s.box(
      [0.42, 0.4, 0.05],
      [
        -2.9 + (index % 5) * 0.575,
        1.55 - Math.floor(index / 5) * 0.55,
        -INNER + 0.06,
      ],
      notes[(index * 3) % notes.length],
      { glow: "#4a4030" },
    );
  s.pillow([1.9, 1.15, 0.08], [MEETING.x, 1.22, -INNER + 0.05], CLAY.navy, {
    radius: 0.04,
  });
  s.box([1.72, 0.97, 0.03], [MEETING.x, 1.22, -INNER + 0.1], "#cddcfb", {
    glow: "#7f9be0",
  });
  s.box([0.8, 0.1, 0.02], [MEETING.x - 0.35, 1.5, -INNER + 0.13], accent);
  for (const [index, height] of [0.2, 0.34, 0.27, 0.46].entries())
    s.box(
      [0.17, height, 0.02],
      [MEETING.x - 0.3 + index * 0.26, 0.86 + height / 2, -INNER + 0.13],
      index === 3 ? accent : "#8fa9e6",
    );
}

function desk(s: Shapes, x: number, accent: string, index: number) {
  s.at([x, FLOOR, DESK_Z], 0, () => {
    s.slab([1.14, 0.08, 0.66], [0, 0.6, 0], "#ffffff", { radius: 0.1 });
    for (const side of [-1, 1])
      s.box([0.08, 0.6, 0.5], [side * 0.47, 0.3, 0], CLAY.shade);
    s.box([0.96, 0.34, 0.04], [0, 0.42, 0.27], CLAY.shade);
    laptop(s, [0.06, 0.68, 0.02]);
    s.cylinder(
      0.055,
      0.12,
      [-0.4, 0.68, 0.08],
      index % 2 ? accent : "#ffffff",
      {
        steps: 10,
        bevel: 0.01,
      },
    );
    s.slab(
      [0.2, 0.05, 0.26],
      [0.44, 0.68, 0.06],
      ["#f6e4a4", "#cfe0fa"][index % 2],
      {
        radius: 0.02,
        bevel: 0.01,
      },
    );
  });
  s.at([x, FLOOR, DESK_Z - 0.74], 0, () => {
    s.cylinder(0.05, 0.38, [0, 0, 0], CLAY.deep, { steps: 8, bevel: 0 });
    s.cylinder(0.22, 0.05, [0, 0, 0], CLAY.deep, { steps: 12, bevel: 0.02 });
    s.slab([0.5, 0.1, 0.46], [0, 0.36, 0], accent, { radius: 0.12 });
    s.pillow([0.48, 0.52, 0.09], [0, 0.72, -0.25], accent, { radius: 0.04 });
  });
}

/** The laptops' backs are what the viewer sees, so they carry the colour. */
function laptop(s: Shapes, [x, y, z]: Triple) {
  s.slab([0.44, 0.03, 0.3], [x, y, z], "#c5d0ee", {
    radius: 0.03,
    bevel: 0.01,
  });
  s.pillow([0.44, 0.3, 0.03], [x, y + 0.17, z + 0.18], CLAY.navy, {
    radius: 0.014,
    turn: [0.22, 0, 0],
  });
}

/** A long table by the glass for those who have no desk of their own. */
function bar(s: Shapes, accent: string) {
  s.at([BAR.x, FLOOR, BAR.z], 0, () => {
    s.slab([BAR.width, 0.08, 0.46], [0, 0.6, 0], "#ffffff", { radius: 0.12 });
    for (const side of [-1, 1])
      s.box([0.08, 0.6, 0.34], [side * (BAR.width / 2 - 0.2), 0.3, 0], accent);
  });
  for (const x of BAR_STOOLS) {
    laptop(s, [x + 0.05, FLOOR + 0.68, BAR.z - 0.05]);
    s.cylinder(0.24, 0.42, [x, FLOOR, BAR.stoolZ], accent, { bevel: 0.06 });
  }
}

function lounge(s: Shapes, accent: string) {
  s.slab([2.5, 0.03, 1.5], [-1.9, FLOOR, -2.6], shade(accent, 0.72), {
    radius: 0.35,
    bevel: 0.01,
  });
  s.at([-1.9, FLOOR, -3.28], 0, () => {
    s.slab([1.9, 0.34, 0.78], [0, 0.06, 0], accent, {
      radius: 0.2,
      bevel: 0.1,
    });
    s.pillow([1.9, 0.62, 0.26], [0, 0.55, -0.28], accent, { radius: 0.12 });
    for (const side of [-1, 1])
      s.pillow([0.24, 0.46, 0.78], [side * 0.9, 0.38, 0], accent, {
        radius: 0.11,
      });
    s.pillow([0.4, 0.34, 0.16], [-0.5, 0.58, -0.06], "#ffffff", {
      radius: 0.07,
      turn: [-0.3, 0.2, 0],
    });
  });
  s.cylinder(0.34, 0.34, [POUF.x, FLOOR, POUF.z], accent, { bevel: 0.1 });
  s.cylinder(0.42, 0.28, [-1.9, FLOOR, -2.2], "#ffffff", { bevel: 0.05 });
  s.slab([0.3, 0.05, 0.22], [-1.86, FLOOR + 0.28, -2.2], GLASS.blue, {
    radius: 0.02,
    bevel: 0.01,
    turn: [0, 0.5, 0],
  });
}

function meetingCorner(s: Shapes, accent: string) {
  s.at([MEETING.x, FLOOR, MEETING.z], 0, () => {
    s.cylinder(1.62, 0.02, [0, 0, 0], shade(accent, 0.72), {
      steps: 40,
      bevel: 0,
    });
    s.cylinder(0.12, 0.58, [0, 0, 0], CLAY.mid, { steps: 10, bevel: 0 });
    s.cylinder(0.4, 0.06, [0, 0, 0], CLAY.mid, { steps: 20 });
    s.cylinder(0.78, 0.09, [0, 0.56, 0], "#ffffff", { steps: 32 });
    s.slab([0.3, 0.02, 0.22], [0.2, 0.65, 0.2], "#cfe0fa", {
      radius: 0.02,
      bevel: 0,
      turn: [0, 0.4, 0],
    });
    s.cylinder(0.05, 0.11, [-0.3, 0.65, 0.12], accent, { steps: 10, bevel: 0 });
    for (let index = 0; index < MEETING.stools; index++) {
      const angle = Math.PI / 4 + (index * Math.PI * 2) / MEETING.stools;
      s.cylinder(
        0.27,
        0.42,
        [Math.sin(angle) * MEETING.reach, 0, Math.cos(angle) * MEETING.reach],
        accent,
        { bevel: 0.06 },
      );
    }
  });
}

/** Coffee and cups; the machine itself is bought in the shop. */
function counter(s: Shapes) {
  s.at([-3.42, FLOOR, 0.15], 0, () => {
    s.slab([0.62, 0.78, 1.9], [0, 0, 0], CLAY.light, { radius: 0.12 });
    s.slab([0.72, 0.09, 2.0], [0, 0.78, 0], "#ffffff", { radius: 0.12 });
    for (const [index, z] of [0.5, 0.66, 0.82].entries())
      s.cylinder(
        0.055,
        0.1,
        [0.08, 0.87, z],
        ["#ffffff", TOY.coral, "#ffffff"][index],
        {
          steps: 10,
          bevel: 0,
        },
      );
  });
}

function whiteboard(s: Shapes, accent: string) {
  s.at([-3.1, FLOOR, -1.85], Math.PI / 2 - 0.25, () => {
    for (const side of [-1, 1])
      s.box([0.05, 1.5, 0.05], [side * 0.5, 0.75, 0], CLAY.deep);
    s.pillow([1.2, 0.8, 0.06], [0, 1.15, 0], "#ffffff", { radius: 0.03 });
    s.box([0.5, 0.05, 0.02], [-0.2, 1.38, 0.04], CLAY.navy);
    s.box([0.34, 0.24, 0.02], [-0.3, 1.1, 0.04], accent);
    s.box([0.34, 0.24, 0.02], [0.18, 1.1, 0.04], "#a9cdf2");
    s.box([0.34, 0.05, 0.02], [0.12, 0.88, 0.04], CLAY.mid);
  });
}

/** The room behind the front wall of a team's building. */
export function officeGeometry(key: string) {
  const accent = teamAccent(key);
  const s = new Shapes();
  walls(s);
  farWall(s, accent);
  lounge(s, accent);
  meetingCorner(s, accent);
  bar(s, accent);
  counter(s);
  whiteboard(s, accent);
  DESKS.forEach((x, index) => {
    desk(s, x, accent, index);
  });
  s.cylinder(0.26, 0.34, [-3.4, FLOOR, 1.75], "#ffffff", { bevel: 0.05 });
  roundTree(s, [-3.4, FLOOR + 0.2, 1.75], 0.46, TOY.mint);
  s.cylinder(0.24, 0.3, [0.35, FLOOR, -3.35], "#ffffff", { bevel: 0.05 });
  pine(s, [0.35, FLOOR + 0.2, -3.35], 0.5, "#7fd3b4");
  s.cylinder(0.24, 0.3, [3.52, FLOOR, 0.15], "#ffffff", { bevel: 0.05 });
  pine(s, [3.52, FLOOR + 0.2, 0.15], 0.4, "#7fd3b4");
  return s.build();
}

/** Glass partitions between the desks and the meeting corner. */
export function officeGlassGeometry() {
  const s = new Shapes();
  s.box([0.05, 1.3, 2.9], [0.42, 0.72, -1.45], "#dfeaff");
  s.box([2.2, 1.3, 0.05], [1.52, 0.72, 0.02], "#dfeaff");
  return s.build();
}
