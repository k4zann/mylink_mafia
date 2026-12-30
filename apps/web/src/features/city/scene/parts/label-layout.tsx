import { useFrame } from "@react-three/fiber";
import { type RefObject, useRef } from "react";
import { type LabelEntry, type Runtime, toScreen } from "../runtime";

const GAP = 4;
/** People's names give up after moving this far from their owners. */
const STEPS = [0, 20, 40];
/** Below this many pixels per unit there is only room for the teams' names. */
const FAR = 10;

const overlaps = (entry: LabelEntry, lift: number, other: LabelEntry) =>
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
}: {
  runtime: Runtime;
  layer: RefObject<HTMLDivElement | null>;
}) {
  const work = useRef({
    fixed: [] as LabelEntry[],
    loose: [] as LabelEntry[],
    placed: [] as LabelEntry[],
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
      entry.left = screen.left;
      entry.top = screen.top;
      (entry.rank === 0 ? fixed : loose).push(entry);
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
      draw(entry, viewport.dpr, true);
    }

    loose.sort(mostImportantFirst);
    for (const entry of loose) {
      const step = STEPS.find((lift) => isFree(entry, lift, placed));
      const fits = step !== undefined;
      if (fits) {
        entry.lift = step;
        placed.push(entry);
      }
      draw(entry, viewport.dpr, fits);
    }
  });

  return null;
}

function isFree(entry: LabelEntry, lift: number, placed: LabelEntry[]) {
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
