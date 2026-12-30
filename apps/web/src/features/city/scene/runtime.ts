import type { Vector3Like } from "three";
import type { Walker } from "./walker";

/** The camera turns by none of its axes, so a point and a scale describe it. */
export type View = {
  /** The point on the ground in the middle of the picture. */
  x: number;
  z: number;
  /** Units per pixel. Unlike pixels per unit, it can be mixed evenly. */
  scale: number;
};

/**
 * What changes every frame. It lives outside React, so that moving people and
 * the camera never render components.
 */
export type Runtime = {
  createdAt: number;
  view: View;
  /** The picture's size in pixels. */
  width: number;
  height: number;
  walkers: Map<number, Walker>;
  /** How far each team's building is open, from 0 to 1. */
  openness: Map<string, number>;
  /** Roof heights, for labels. */
  roofs: Map<string, number>;
  labels: Map<string, LabelEntry>;
};

export type LabelEntry = {
  element: HTMLElement;
  /** Writes the point the label stands on, or answers false to hide the label. */
  anchor: (target: { x: number; y: number; z: number }) => boolean;
  /** Labels above 0 give way to others: the smaller number is placed first. */
  rank: number;
  /** Moves it sideways by its own width, for labels that stand in a row. */
  shift: number;
  /** Other labels stay off the face under this one. */
  guardsFace: boolean;
  width: number;
  height: number;
  /** Where it was last drawn. `lift` keeps it off other labels. */
  left: number;
  top: number;
  lift: number;
  shown: boolean;
};

export const createRuntime = (): Runtime => ({
  createdAt: performance.now(),
  view: { x: 0, z: 0, scale: 0.08 },
  width: 1,
  height: 1,
  walkers: new Map(),
  openness: new Map(),
  roofs: new Map(),
  labels: new Map(),
});

const ELEVATION = (40 * Math.PI) / 180;
export const SIN = Math.sin(ELEVATION);
export const COS = Math.cos(ELEVATION);

/** Where a point of the city is in the picture, in pixels from its top left. */
export function toScreen(
  { view, width, height }: Runtime,
  { x, y, z }: Vector3Like,
  target: { left: number; top: number },
) {
  const right = (x - view.x - (z - view.z)) / Math.SQRT2;
  const down = (x - view.x + (z - view.z)) / Math.SQRT2;
  target.left = width / 2 + right / view.scale;
  target.top = height / 2 + (down * SIN - y * COS) / view.scale;
  return target;
}

/** Moves a point on the ground by pixels of the picture. */
export function pan(
  point: { x: number; z: number },
  right: number,
  down: number,
  scale: number,
) {
  const across = right * scale;
  const along = (down * scale) / SIN;
  point.x += (across + along) / Math.SQRT2;
  point.z += (along - across) / Math.SQRT2;
}
