import {
  cellCenter,
  ISLAND,
  type Point,
  placeCenter,
  TEAM_CELLS,
} from "./layout";
import { pan, type View } from "./runtime";
import type { CitySceneProps, SceneFocus } from "./types";

export type Insets = Required<NonNullable<CitySceneProps["insets"]>>;

type Frame = {
  center: Point;
  /** What has to fit, in units of the picture. */
  width: number;
  height: number;
  /** Moves the frame down the picture, in units. */
  below?: number;
};

export const WHOLE_CITY: Frame = {
  center: { x: 0, z: 0 },
  width: 85,
  height: 65,
  below: -2,
};

const CLOSEST = 1 / 100;

/** What the camera has to show, or null when it is not in the city (yet). */
export function frameOf(
  focus: SceneFocus | null,
  teamKeys: Map<number, string>,
  personAt: (id: number) => Point | undefined,
): Frame | null {
  if (!focus) return WHOLE_CITY;
  if (focus.kind === "team") {
    const cell = TEAM_CELLS[teamKeys.get(focus.teamId) ?? ""];
    return (
      cell && { center: cellCenter(cell), width: 19.5, height: 15.5, below: -1 }
    );
  }
  if (focus.kind === "place") {
    const wide = focus.place === "homes";
    return {
      center: placeCenter(focus.place),
      width: wide ? 32 : 19.5,
      height: wide ? 22 : 15,
      below: -0.8,
    };
  }
  const center = personAt(focus.personId);
  return center ? { center, width: 14, height: 11, below: -0.6 } : null;
}

/** The view that puts a frame in the middle of the part without panels. */
export function viewOf(
  { center, width, height, below = 0 }: Frame,
  picture: { width: number; height: number },
  insets: Insets,
  target: View,
): View {
  const freeWidth = Math.max(120, picture.width - insets.left - insets.right);
  const freeHeight = Math.max(120, picture.height - insets.top - insets.bottom);
  target.scale = Math.max(width / freeWidth, height / freeHeight, CLOSEST);
  target.x = center.x;
  target.z = center.z;
  pan(
    target,
    (insets.right - insets.left) / 2,
    (insets.bottom - insets.top) / 2 + below / target.scale,
    target.scale,
  );
  return target;
}

/** Zooms towards a point of the picture, given in pixels from its middle. */
export function zoomAt(
  view: View,
  factor: number,
  right: number,
  down: number,
  farthest: number,
) {
  const scale = Math.min(farthest, Math.max(CLOSEST, view.scale / factor));
  pan(view, right, down, view.scale - scale);
  view.scale = scale;
}

/** Keeps the city in the picture. The closer the camera, the farther it may go. */
export function clampView(view: View, picture: { width: number }) {
  const half = (picture.width * view.scale) / 2;
  const reach = Math.min(ISLAND, Math.max(14, ISLAND + 12 - half * 0.6));
  view.x = Math.min(reach, Math.max(-reach, view.x));
  view.z = Math.min(reach, Math.max(-reach, view.z));
}
