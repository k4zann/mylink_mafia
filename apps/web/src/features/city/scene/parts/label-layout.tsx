import { useFrame } from "@react-three/fiber";
import { type RefObject, useRef } from "react";
import type { Insets } from "../camera";
import { COS, type LabelEntry, type Runtime, toScreen } from "../runtime";

const GAP = 4;
/** People's names give up after moving this far from their owners. */
const STEPS = [0, 20, 40];
/** Below this many pixels per unit there is only room for the teams' names. */
const FAR = 10;

type Box = Pick<LabelEntry, "left" | "top" | "width" | "height" | "lift">;

/** A head's size in units. */
const FACE = { width: 0.75, height: 1 };

const overlaps = (entry: Box, lift: number, other: Box) =>
  Math.abs(entry.left - other.left) < (entry.width + other.width) / 2 + GAP &&
  entry.top - lift - entry.height < other.top - other.lift + GAP &&
  entry.top - lift > other.top - other.lift - other.height - GAP;

const lowestFirst = (a: LabelEntry, b: LabelEntry) => b.top - a.top;
const mostImportantFirst = (a: LabelEntry, b: LabelEntry) =>
  a.rank - b.rank || b.top - a.top;

/** Puts the HTML labels over the picture, after the camera and people have moved. */
export function LabelLayout({
  runtime,
  layer,
  insets,
}: {
  runtime: Runtime;
  layer: RefObject<HTMLDivElement | null>;
  insets: Insets;
}) {
  const work = useRef({
    fixed: [] as LabelEntry[],
    loose: [] as LabelEntry[],
    placed: [] as Box[],
    face: { left: 0, top: 0, width: 0, height: 0, lift: 0 } as Box,
    point: { x: 0, y: 0, z: 0 },
    screen: { left: 0, top: 0 },
    far: false,
  });

  useFrame(({ viewport }, delta) => {
    const state = work.current;
    const { fixed, loose, placed, point, screen } = state;
    fixed.length = loose.length = placed.length = 0;

    const far = 1 / runtime.view.scale < FAR;
    if (layer.current && far !== state.far) {
      state.far = far;
      layer.current.toggleAttribute("data-far", far);
    }

    for (const entry of runtime.labels.values()) {
      const exists = entry.anchor(point);
      if (exists !== entry.shown) {
        entry.shown = exists;
        entry.element.style.display = exists ? "" : "none";
      }
      if (!exists) continue;
      toScreen(runtime, point, screen);
      entry.left = screen.left + entry.shift * (entry.width + GAP);
      entry.top = screen.top;
      if (isInside(entry, 0, runtime, insets))
        (entry.rank === 0 ? fixed : loose).push(entry);
      else {
        if (entry.element === document.activeElement)
          moveInside(entry, runtime, insets);
        draw(entry, viewport.dpr, false);
      }
    }

    fixed.sort(lowestFirst);
    for (const entry of fixed) {
      let lift = 0;
      for (const other of placed)
        if (overlaps(entry, lift, other))
          lift = entry.top - (other.top - other.lift - other.height - GAP);
      // Labels slide apart instead of jumping when the camera moves.
      entry.lift += (lift - entry.lift) * (1 - Math.exp(-delta * 14));
      if (Math.abs(lift - entry.lift) < 0.5) entry.lift = lift;
      placed.push(entry);
      draw(entry, viewport.dpr, isInside(entry, entry.lift, runtime, insets));
    }

    loose.sort(mostImportantFirst);
    for (const entry of loose) {
      const step = STEPS.find(
        (lift) =>
          isFree(entry, lift, placed) && isInside(entry, lift, runtime, insets),
      );
      const fits = step !== undefined;
      if (fits) {
        entry.lift = step;
        placed.push(entry);
      }
      draw(entry, viewport.dpr, fits);
      if (entry.guardsFace) {
        const { face } = state;
        const height = (FACE.height * COS) / runtime.view.scale;
        face.left = entry.left;
        face.top = entry.top + height;
        face.width = FACE.width / runtime.view.scale;
        // The label itself stands right on it.
        face.height = height - GAP * 2;
        placed.push(face);
      }
    }
  });

  return null;
}

/** Whether a label's middle half is in the part that no header or panel covers. */
const isInside = (
  { left, top, width, height }: LabelEntry,
  lift: number,
  picture: { width: number; height: number },
  insets: Insets,
) => {
  const middle = top - lift - height / 2;
  return (
    left - width / 4 >= insets.left &&
    left + width / 4 <= picture.width - insets.right &&
    middle >= insets.top &&
    middle <= picture.height - insets.bottom
  );
};

/** A label chosen with the keyboard must be seen, even when its owner is not. */
function moveInside(
  entry: LabelEntry,
  picture: { width: number; height: number },
  insets: Insets,
) {
  const half = entry.width / 2;
  entry.lift = 0;
  entry.left = Math.min(
    picture.width - insets.right - half,
    Math.max(insets.left + half, entry.left),
  );
  entry.top = Math.min(
    picture.height - insets.bottom,
    Math.max(insets.top + entry.height, entry.top),
  );
}

function isFree(entry: Box, lift: number, placed: Box[]) {
  for (const other of placed) if (overlaps(entry, lift, other)) return false;
  return true;
}

function draw(entry: LabelEntry, dpr: number, fits: boolean) {
  const { element, left, top, lift, width, height } = entry;
  // Whole pixels keep the text sharp.
  const x = Math.round((left - width / 2) * dpr) / dpr;
  const y = Math.round((top - lift - height) * dpr) / dpr;
  const transform = `translate3d(${x}px, ${y}px, 0)`;
  if (element.style.transform !== transform)
    element.style.transform = transform;
  if (fits === element.hasAttribute("data-crowded"))
    element.toggleAttribute("data-crowded", !fits);
}
