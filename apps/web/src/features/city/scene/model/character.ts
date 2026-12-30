import type { BufferGeometry } from "three";
import type { Person } from "../../api";
import { shade } from "../../avatar-colors";
import { CLAY, TOY } from "./palette";
import { Shapes, type Triple } from "./shapes";

export type CharacterLook = Pick<Person, "appearance" | "look"> &
  Partial<Pick<Person, "occasion">>;

/** The moving parts of a character, in the order of its skeleton. */
export const BONES = {
  body: 0,
  head: 1,
  leftArm: 2,
  rightArm: 3,
  leftLeg: 4,
  rightLeg: 5,
} as const;

/** Where each part turns, from the feet. A character looks along +z. */
export const JOINTS: Record<keyof typeof BONES, Triple> = {
  body: [0, 0.56, 0],
  head: [0, 1.08, 0],
  leftArm: [0.35, 1.0, 0],
  rightArm: [-0.35, 1.0, 0],
  leftLeg: [0.15, 0.56, 0],
  rightLeg: [-0.15, 0.56, 0],
};

const SHOES = "#f1f3f9";
const INK = "#1d2333";
const GOLD = { cloth: "#f0b429", lapel: "#c4831a" } as const;
const NIGHT_SHINE = 0.24;

type Outfit = {
  sleeves: string;
  /** The lower half of the arm; the same as the sleeve when it is long. */
  cuffs: string;
  legs: string;
  shoes: string;
  /** How far the chest comes forward, for what hangs on it. */
  front: number;
  torso: (s: Shapes) => void;
};

const HERO = { cloth: "#e2a21b", cape: "#c2413a", trim: "#fff3d0" } as const;
const SUIT = "#26324e";
const VEST = "#0a6fc2";
const RED = "#c94a53";

const TORSO: Triple = [0.58, 0.56, 0.36];

function plainTorso(s: Shapes, color: string, steps: number) {
  s.pillow(TORSO, [0, 0.8, 0], color, { radius: 0.13, steps });
}

function badge(s: Shapes, [x, y, z]: Triple) {
  s.box([0.022, 0.2, 0.012], [x, y + 0.16, z - 0.005], TOY.blue);
  s.pillow([0.14, 0.17, 0.025], [x, y, z], "#ffffff", {
    radius: 0.012,
    steps: 1,
  });
  s.box([0.14, 0.045, 0.028], [x, y + 0.025, z + 0.001], TOY.blue);
}

/** A jacket with a shirt and lapels; what else is on it differs. */
function jacketTorso(
  s: Shapes,
  jacket: string,
  lapel: string,
  pocket: string,
  steps: number,
) {
  plainTorso(s, jacket, steps);
  s.pillow([0.22, 0.42, 0.03], [0, 0.88, 0.175], "#ffffff", {
    radius: 0.012,
    steps: 1,
  });
  for (const side of [-1, 1])
    s.pillow([0.12, 0.42, 0.03], [side * 0.145, 0.88, 0.19], lapel, {
      radius: 0.012,
      steps: 1,
      turn: [0, 0, side * -0.18],
    });
  s.box([0.1, 0.05, 0.015], [0.19, 0.94, 0.215], pocket);
}

function star(s: Shapes, at: Triple, size: number, color: string) {
  for (let index = 0; index < 5; index++)
    s.at(at, [0, 0, (index * Math.PI * 2) / 5], () => {
      s.cone(0.042 * size, 0.11 * size, [0, 0, 0], color, {
        steps: 4,
        scale: [1, 1, 0.35],
      });
    });
}

/** A suit, a vest and a hero's costume have their own colours. */
function outfit(
  kind: string,
  top: string,
  pants: string,
  skin: string,
  steps: number,
) {
  const color = { hero: HERO.cloth, vest: VEST }[kind] ?? top;
  const dark = shade(color, -0.22);
  const outfits: Record<string, Outfit> = {
    tshirt: {
      sleeves: color,
      cuffs: color,
      legs: pants,
      shoes: SHOES,
      front: 0.188,
      torso(s) {
        plainTorso(s, color, steps);
        s.cylinder(0.14, 0.05, [0, 1.045, 0], dark, { steps: 16, bevel: 0.02 });
      },
    },
    hoodie: {
      sleeves: color,
      cuffs: color,
      legs: pants,
      shoes: SHOES,
      front: 0.235,
      torso(s) {
        s.pillow([0.64, 0.56, 0.42], [0, 0.8, 0], color, {
          radius: 0.15,
          steps,
        });
        s.pillow([0.6, 0.1, 0.4], [0, 0.55, 0], dark, { radius: 0.045 });
        s.pillow([0.36, 0.18, 0.05], [0, 0.67, 0.205], dark, { radius: 0.024 });
        // The hood lies on the back and shows around the neck.
        s.pillow([0.5, 0.28, 0.24], [0, 1.02, -0.17], dark, {
          radius: 0.11,
          steps,
        });
        s.ring(0.19, 0.055, [0, 1.06, 0.01], dark, {
          turn: [Math.PI / 2 - 0.15, 0, 0],
          steps: 20,
        });
        for (const x of [-0.07, 0.07]) {
          s.box([0.022, 0.2, 0.022], [x, 0.94, 0.215], "#ffffff");
          s.sphere(0.02, [x, 0.84, 0.215], "#ffffff", { steps: 6 });
        }
      },
    },
    dress: {
      sleeves: color,
      cuffs: skin,
      legs: skin,
      shoes: dark,
      front: 0.178,
      torso(s) {
        s.pillow([0.54, 0.44, 0.34], [0, 0.88, 0], color, {
          radius: 0.13,
          steps,
        });
        s.lathe(
          [
            [0, 0.3],
            [0.43, 0.3],
            [0.44, 0.34],
            [0.25, 0.76],
            [0.22, 0.8],
          ],
          [0, 0, 0],
          color,
          { steps: 24, scale: [1, 1, 0.82] },
        );
        s.lathe(
          [
            [0.435, 0.3],
            [0.448, 0.33],
            [0.42, 0.4],
          ],
          [0, 0, 0],
          "#ffffff",
          { steps: 24, scale: [1.01, 1, 0.83] },
        );
        s.lathe(
          [
            [0.262, 0.74],
            [0.268, 0.79],
            [0.262, 0.84],
          ],
          [0, 0, 0],
          dark,
          { steps: 24, scale: [1.06, 1, 0.75] },
        );
      },
    },
    suit: {
      sleeves: SUIT,
      cuffs: SUIT,
      legs: SUIT,
      shoes: "#151b2b",
      front: 0.2,
      torso(s) {
        jacketTorso(s, SUIT, "#3a4a70", "#ffffff", steps);
        tie(s, 0.195);
      },
    },
    // Only the employee of the month wears it.
    gold_jacket: {
      sleeves: GOLD.cloth,
      cuffs: GOLD.cloth,
      legs: SUIT,
      shoes: "#151b2b",
      front: 0.2,
      torso(s) {
        jacketTorso(s, GOLD.cloth, GOLD.lapel, "#ffffff", steps);
        s.pillow([0.6, 0.07, 0.38], [0, 0.57, 0], GOLD.lapel, {
          radius: 0.03,
        });
        // A bow tie, and a star where others wear their badge.
        for (const side of [-1, 1])
          s.pillow([0.1, 0.1, 0.05], [side * 0.055, 1.0, 0.205], CLAY.ink, {
            radius: 0.02,
            turn: [0, 0, (side * Math.PI) / 4],
          });
        s.sphere(0.03, [0, 1.0, 0.225], CLAY.ink, { steps: 8 });
        star(s, [-0.2, 0.93, 0.215], 0.95, "#ffffff");
        for (const y of [0.66, 0.76])
          s.sphere(0.022, [0, y, 0.2], GOLD.lapel, { steps: 8 });
      },
    },
    vest: {
      sleeves: "#f4f6fc",
      cuffs: "#f4f6fc",
      legs: pants,
      shoes: SHOES,
      front: 0.215,
      torso(s) {
        s.pillow([0.54, 0.54, 0.33], [0, 0.8, 0], "#f4f6fc", {
          radius: 0.12,
          steps,
        });
        for (const side of [-1, 1])
          s.pillow([0.22, 0.5, 0.41], [side * 0.2, 0.79, 0], color, {
            radius: 0.075,
            steps,
          });
        s.pillow([0.56, 0.5, 0.1], [0, 0.79, -0.165], color, {
          radius: 0.045,
        });
        for (const y of [0.68, 0.84])
          for (const side of [-1, 1])
            s.box([0.19, 0.016, 0.01], [side * 0.2, y, 0.206], dark);
      },
    },
    hero: {
      sleeves: color,
      cuffs: HERO.trim,
      legs: "#35438a",
      shoes: TOY.gold,
      front: 0.2,
      torso(s) {
        const { cape } = HERO;
        plainTorso(s, color, steps);
        s.pillow([0.6, 0.09, 0.38], [0, 0.57, 0], HERO.trim, { radius: 0.04 });
        s.cylinder(0.14, 0.03, [0, 0.86, 0.165], HERO.trim, {
          turn: [Math.PI / 2, 0, 0],
          steps: 20,
          bevel: 0.01,
        });
        star(s, [0, 0.86, 0.2], 1, cape);
        s.at([0, 1.04, -0.2], [0.17, 0, 0], () => {
          s.pillow([0.6, 0.86, 0.05], [0, -0.42, 0], cape, {
            radius: 0.024,
            steps,
          });
        });
        s.pillow([0.6, 0.1, 0.4], [0, 1.03, -0.02], cape, { radius: 0.045 });
      },
    },
  };
  return outfits[kind] ?? outfits.tshirt;
}

/** `covered` hair leaves room for a cap: curls and a bun stay below it. */
function hair(
  s: Shapes,
  kind: string,
  color: string,
  steps: number,
  covered: boolean,
) {
  const light = shade(color, 0.08);
  const cap = (height = 0.2) => {
    s.pillow([0.64, height, 0.6], [0, 1.62, -0.02], color, {
      radius: 0.09,
      steps,
    });
    s.pillow([0.62, 0.4, 0.16], [0, 1.46, -0.25], color, {
      radius: 0.07,
      steps,
    });
    for (const side of [-1, 1])
      s.pillow([0.08, 0.22, 0.34], [side * 0.3, 1.5, -0.1], color, {
        radius: 0.035,
      });
  };
  switch (kind) {
    case "long":
      cap();
      s.pillow([0.66, 0.72, 0.2], [0, 1.28, -0.25], color, {
        radius: 0.09,
        steps,
      });
      for (const side of [-1, 1])
        s.pillow([0.11, 0.58, 0.3], [side * 0.315, 1.35, -0.09], color, {
          radius: 0.05,
        });
      s.pillow([0.6, 0.11, 0.09], [0, 1.6, 0.265], light, { radius: 0.04 });
      break;
    case "bun":
      cap();
      s.sphere(0.17, covered ? [0, 1.45, -0.4] : [0, 1.8, -0.14], color, {
        steps: 16,
      });
      if (!covered)
        s.ring(0.1, 0.035, [0, 1.71, -0.12], light, {
          turn: [Math.PI / 2, 0, 0],
          steps: 14,
        });
      s.pillow([0.6, 0.1, 0.09], [0, 1.61, 0.265], color, { radius: 0.04 });
      break;
    case "curly":
      cap(0.16);
      for (const [x, y, z, size] of [
        [-0.24, 1.66, 0.18, 0.12],
        [-0.08, 1.7, 0.22, 0.125],
        [0.09, 1.69, 0.22, 0.12],
        [0.24, 1.65, 0.17, 0.12],
        [-0.28, 1.66, -0.02, 0.13],
        [0.28, 1.66, -0.02, 0.13],
        [-0.13, 1.76, 0.02, 0.14],
        [0.13, 1.76, 0.0, 0.14],
        [0, 1.75, -0.17, 0.15],
        [-0.25, 1.6, -0.22, 0.14],
        [0.25, 1.6, -0.22, 0.14],
        [0, 1.56, -0.31, 0.14],
        [-0.31, 1.48, -0.12, 0.1],
        [0.31, 1.48, -0.12, 0.1],
      ]) {
        if (covered && y > 1.6) continue;
        s.sphere(size, [x, covered ? y - 0.12 : y, z], color, { steps: 10 });
      }
      break;
    case "side":
      cap(0.22);
      s.pillow([0.5, 0.2, 0.15], [0.1, 1.6, 0.24], color, {
        radius: 0.07,
        steps,
        turn: [0, 0, -0.2],
      });
      s.pillow([0.2, 0.12, 0.12], [-0.2, 1.65, 0.24], light, { radius: 0.05 });
      break;
    // A headscarf: `color` is the scarf's, and no hair shows.
    case "scarf":
      s.pillow([0.68, 0.24, 0.62], [0, 1.6, -0.02], color, {
        radius: 0.1,
        steps,
      });
      s.pillow([0.68, 0.74, 0.24], [0, 1.3, -0.24], color, {
        radius: 0.1,
        steps,
      });
      for (const side of [-1, 1])
        s.pillow([0.12, 0.62, 0.4], [side * 0.3, 1.32, -0.04], color, {
          radius: 0.055,
        });
      s.pillow([0.6, 0.1, 0.09], [0, 1.63, 0.265], light, { radius: 0.04 });
      s.pillow([0.56, 0.16, 0.5], [0, 1.07, 0.02], color, { radius: 0.07 });
      break;
    case "bald":
      for (const side of [-1, 1])
        s.pillow([0.06, 0.16, 0.32], [side * 0.29, 1.42, -0.08], color, {
          radius: 0.028,
        });
      s.pillow([0.58, 0.16, 0.08], [0, 1.42, -0.25], color, { radius: 0.035 });
      break;
    default:
      cap();
      s.pillow([0.42, 0.13, 0.12], [-0.1, 1.63, 0.25], color, {
        radius: 0.05,
        steps,
      });
      s.pillow([0.26, 0.1, 0.1], [0.19, 1.645, 0.24], light, { radius: 0.045 });
  }
}

function tie(s: Shapes, front: number) {
  s.pillow([0.08, 0.34, 0.03], [0, 0.88, front], RED, {
    radius: 0.012,
    steps: 1,
  });
  s.pillow([0.1, 0.07, 0.035], [0, 1.045, front], RED, {
    radius: 0.014,
    steps: 1,
  });
}

function straps(s: Shapes, front: number, color: string) {
  for (const side of [-1, 1]) {
    s.box([0.06, 0.5, 0.014], [side * 0.2, 0.84, front + 0.008], color);
    s.box([0.06, 0.014, 0.4], [side * 0.2, 1.085, 0], color);
  }
}

/** What hangs on the chest or the back. `front` is where the chest ends. */
function bodyAccessory(s: Shapes, kind: string, front: number) {
  switch (kind) {
    case "medal":
      medal(s, front + 0.012);
      break;
    case "badge":
      badge(s, [0.13, 0.76, front]);
      break;
    case "tie":
      tie(s, front + 0.007);
      break;
    case "scarf":
      s.ring(0.19, 0.075, [0, 1.07, 0], "#e4633f", {
        turn: [Math.PI / 2, 0, 0],
        steps: 20,
      });
      s.pillow([0.12, 0.3, 0.05], [0.12, 0.93, front + 0.02], "#e4633f", {
        radius: 0.022,
      });
      break;
    case "backpack":
      s.pillow([0.46, 0.5, 0.22], [0, 0.82, -0.28], "#e09a1a", {
        radius: 0.09,
      });
      s.pillow([0.3, 0.18, 0.06], [0, 0.72, -0.39], "#b87a0e", {
        radius: 0.025,
      });
      straps(s, front, "#b87a0e");
      break;
    case "jetpack":
      for (const side of [-1, 1]) {
        s.cylinder(0.115, 0.5, [side * 0.13, 0.6, -0.29], "#eef3fb", {
          steps: 18,
          bevel: 0.02,
        });
        s.sphere(0.115, [side * 0.13, 1.1, -0.29], "#e4633f", { steps: 12 });
        s.cone(0.1, 0.12, [side * 0.13, 0.6, -0.29], "#26323a", {
          steps: 14,
          turn: [Math.PI, 0, 0],
        });
        s.cone(0.07, 0.2, [side * 0.13, 0.5, -0.29], "#ffb020", {
          steps: 12,
          turn: [Math.PI, 0, 0],
        });
      }
      s.pillow([0.3, 0.12, 0.14], [0, 0.82, -0.24], TOY.blue, { radius: 0.03 });
      straps(s, front, "#26323a");
      break;
  }
}

function accessory(s: Shapes, kind: string) {
  switch (kind) {
    case "cap":
      s.pillow([0.67, 0.22, 0.63], [0, 1.66, -0.02], RED, { radius: 0.1 });
      s.pillow([0.5, 0.05, 0.34], [0, 1.59, 0.39], shade(RED, -0.25), {
        radius: 0.024,
        turn: [0.1, 0, 0],
      });
      s.sphere(0.04, [0, 1.77, -0.02], shade(RED, -0.25), { steps: 8 });
      break;
    case "headphones":
      s.ring(0.36, 0.035, [0, 1.42, -0.02], CLAY.ink, {
        arc: Math.PI,
        steps: 24,
      });
      for (const side of [-1, 1]) {
        s.pillow([0.11, 0.24, 0.22], [side * 0.36, 1.38, -0.02], CLAY.ink, {
          radius: 0.05,
        });
        s.pillow([0.04, 0.15, 0.14], [side * 0.425, 1.38, -0.02], TOY.blue, {
          radius: 0.018,
        });
      }
      break;
    case "glasses":
      for (const side of [-1, 1]) {
        s.ring(0.096, 0.017, [side * 0.125, 1.385, 0.285], INK, { steps: 18 });
        s.box([0.02, 0.025, 0.26], [side * 0.285, 1.4, 0.14], INK);
      }
      s.box([0.07, 0.022, 0.02], [0, 1.39, 0.3], INK);
      break;
    case "graduation_cap":
      s.pillow([0.6, 0.14, 0.56], [0, 1.69, -0.02], CLAY.ink, { radius: 0.05 });
      s.pillow([0.86, 0.05, 0.86], [0, 1.79, -0.02], CLAY.navy, {
        radius: 0.022,
        turn: [0, Math.PI / 4, 0],
      });
      s.sphere(0.035, [0, 1.83, -0.02], TOY.gold, { steps: 8 });
      s.box([0.02, 0.02, 0.4], [0.16, 1.825, 0.12], TOY.gold, {
        turn: [0, 0.85, 0],
      });
      s.box([0.025, 0.2, 0.025], [0.32, 1.72, 0.26], TOY.gold);
      s.cone(0.045, 0.1, [0.32, 1.56, 0.26], TOY.gold, { steps: 8 });
      break;
  }
}

/** Stands on whatever is on the head, a little to one side. */
function partyHat(s: Shapes, hairKind: string, wears: string[]) {
  const hats: Record<string, number> = { cap: 1.74, graduation_cap: 1.8 };
  const tops: Record<string, number> = { curly: 1.8, bald: 1.59 };
  const height = Math.max(
    ...wears.map((kind) => hats[kind] ?? 0),
    tops[hairKind] ?? 1.68,
  );
  s.at([hairKind === "bald" ? 0.05 : 0.1, height, 0.06], [0.1, 0, -0.2], () => {
    s.cone(0.17, 0.42, [0, 0, 0], TOY.coral, { steps: 20 });
    s.ring(0.155, 0.028, [0, 0.03, 0], "#ffffff", {
      turn: [Math.PI / 2, 0, 0],
      steps: 20,
    });
    s.ring(0.096, 0.026, [0, 0.19, 0], TOY.yellow, {
      turn: [Math.PI / 2, 0, 0],
      steps: 16,
    });
    s.sphere(0.065, [0, 0.42, 0], TOY.yellow, { steps: 10 });
  });
}

function medal(s: Shapes, front: number) {
  for (const side of [-1, 1])
    s.box([0.035, 0.26, 0.014], [side * 0.05 - 0.09, 0.95, front], TOY.coral, {
      turn: [0, 0, side * 0.36],
    });
  s.cylinder(0.085, 0.035, [-0.09, 0.79, front - 0.01], TOY.gold, {
    turn: [Math.PI / 2, 0, 0],
    steps: 18,
    bevel: 0.01,
  });
  s.cylinder(0.05, 0.02, [-0.09, 0.79, front + 0.015], "#ffe19a", {
    turn: [Math.PI / 2, 0, 0],
    steps: 14,
    bevel: 0,
  });
}

function face(s: Shapes, skin: string, kind: string, steps: number) {
  s.cylinder(0.12, 0.12, [0, 1.02, 0], shade(skin, -0.14), {
    steps: 12,
    bevel: 0,
  });
  s.pillow([0.58, 0.54, 0.52], [0, 1.36, 0], skin, { radius: 0.15, steps });
  for (const side of [-1, 1]) {
    s.sphere(0.065, [side * 0.295, 1.34, 0], shade(skin, -0.06), {
      steps: 10,
      scale: [0.6, 1, 0.9],
    });
    // A closed eye is an arch. A character looks at us, so its left eye is on our right.
    if (kind === "laugh" || (kind === "wink" && side > 0))
      s.ring(0.042, 0.013, [side * 0.125, 1.37, 0.258], INK, {
        arc: Math.PI * 0.84,
        turn: [0, 0, Math.PI * 0.08],
        steps: 10,
      });
    else
      s.sphere(0.042, [side * 0.125, 1.385, 0.25], INK, {
        steps: 10,
        scale: [1, 1.12, 0.5],
      });
    s.sphere(0.045, [side * 0.195, 1.285, 0.244], "#f08d80", {
      steps: 10,
      scale: [1.15, 0.7, 0.3],
    });
  }
  if (kind === "calm") s.box([0.1, 0.02, 0.014], [0, 1.262, 0.262], "#a63d2f");
  else if (kind === "laugh")
    s.sphere(0.066, [0, 1.262, 0.24], "#8a3a34", {
      steps: 12,
      scale: [1.35, 0.8, 0.4],
    });
  else
    s.ring(0.06, 0.014, [0, 1.295, 0.258], "#a63d2f", {
      arc: Math.PI * 0.84,
      turn: [0, 0, Math.PI * 1.08],
      steps: 12,
    });
}

/** `steps` is how smooth the corners are: 2 in the city, more close up. */
export function characterGeometry(
  { appearance, look, occasion }: CharacterLook,
  steps = 2,
): BufferGeometry {
  const { skin, hair: hairKind } = appearance;
  const hairColor =
    hairKind === "scarf" ? appearance.scarf_color : appearance.hair_color;
  const clothes = outfit(look.outfit, look.color, look.pants, skin, steps);
  const s = new Shapes();

  s.onBone(BONES.body, () => {
    clothes.torso(s);
    s.pillow([0.5, 0.16, 0.32], [0, 0.55, 0], clothes.legs, { radius: 0.06 });
    for (const kind of look.accessories) bodyAccessory(s, kind, clothes.front);
  });
  s.onBone(BONES.head, () => {
    face(s, skin, appearance.face, steps);
    const covered = look.accessories.some((kind) =>
      ["cap", "graduation_cap"].includes(kind),
    );
    hair(s, hairKind, hairColor, steps, covered);
    for (const kind of look.accessories) accessory(s, kind);
    if (occasion === "birthday") partyHat(s, hairKind, look.accessories);
  });
  for (const side of [1, -1] as const) {
    s.onBone(side > 0 ? BONES.leftArm : BONES.rightArm, () => {
      s.pillow([0.17, 0.3, 0.2], [side * 0.375, 0.93, 0], clothes.sleeves, {
        radius: 0.075,
        steps,
      });
      s.pillow([0.15, 0.27, 0.17], [side * 0.385, 0.74, 0], clothes.cuffs, {
        radius: 0.06,
        steps,
      });
      s.sphere(0.085, [side * 0.385, 0.58, 0], skin, { steps: 12 });
    });
    s.onBone(side > 0 ? BONES.leftLeg : BONES.rightLeg, () => {
      s.pillow([0.22, 0.46, 0.24], [side * 0.14, 0.34, 0], clothes.legs, {
        radius: 0.05,
        steps,
      });
      s.pillow([0.23, 0.13, 0.33], [side * 0.14, 0.07, 0.04], clothes.shoes, {
        radius: 0.06,
        steps,
      });
    });
  }
  const geometry = s.build({ skinned: true });
  // People shine a little at night, or nobody could be found in the dark.
  const colors = geometry.getAttribute("color").array;
  const glows = geometry.getAttribute("glow").array;
  for (let index = 0; index < colors.length; index++)
    glows[index] = colors[index] * NIGHT_SHINE;
  return geometry;
}

const cityGeometries = new Map<string, BufferGeometry>();

export const lookKey = ({ appearance, look, occasion }: CharacterLook) =>
  [
    ...Object.values(appearance),
    look.outfit,
    look.accessories,
    look.color,
    look.pants,
    occasion === "birthday",
  ].join(" ");

/** People who look the same share one geometry, and a look is built only once. */
export function cachedCharacterGeometry(person: CharacterLook) {
  const key = lookKey(person);
  let geometry = cityGeometries.get(key);
  if (!geometry) {
    geometry = characterGeometry(person);
    cityGeometries.set(key, geometry);
  }
  return geometry;
}

/** Frees the graphics memory. The shapes stay, so the next visit starts quickly. */
export function releaseCharacters() {
  for (const geometry of cityGeometries.values()) geometry.dispose();
}
