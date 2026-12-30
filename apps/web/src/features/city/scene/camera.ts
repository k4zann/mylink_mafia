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
  /** Pixels over the frame for a label, whose size does not follow the zoom. */
  label?: number;
  /** Units per pixel at the closest, where a large picture has room to spare. */
  closest?: number;
};

export const WHOLE_CITY: Frame = {
  center: { x: 0, z: 0 },
  width: 85,
  height: 65,
  below: -2,
};

const CLOSEST = 1 / 100;

/** A team's block with its open office, whose far corner is the highest point. */
const OFFICE_FRAME = {
  width: 15,
  height: 10.2,
  below: -0.4,
  label: 68,
  closest: 1 / 56,
};
/** Close enough to recognise a face. */
const PERSON_FRAME = { width: 9, height: 6.5, below: -0.9, closest: 1 / 74 };

/** What the camera has to show, or null when it is not in the city (yet). */
export function frameOf(
  focus: SceneFocus | null,
  teamKeys: Map<number, string>,
  personAt: (id: number) => (Point & { office: string | null }) | undefined,
): Frame | null {
  if (!focus) return WHOLE_CITY;
  if (focus.kind === "team") {
    const cell = TEAM_CELLS[teamKeys.get(focus.teamId) ?? ""];
    return cell && { center: cellCenter(cell), ...OFFICE_FRAME };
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
  const person = personAt(focus.personId);
  if (!person) return null;
  // Closer, a panel would cover a part of the room and of the team around them.
  return person.office
    ? { center: cellCenter(TEAM_CELLS[person.office]), ...OFFICE_FRAME }
    : { center: person, ...PERSON_FRAME };
}

/** The view that puts a frame in the middle of the part without panels. */
export function viewOf(
  { center, width, height, below = 0, label = 0, closest = CLOSEST }: Frame,
  picture: { width: number; height: number },
  insets: Insets,
  target: View,
): View {
  const freeWidth = Math.max(120, picture.width - insets.left - insets.right);
  const top = insets.top + label;
  const freeHeight = Math.max(120, picture.height - top - insets.bottom);
  target.scale = Math.max(width / freeWidth, height / freeHeight, closest);
  target.x = center.x;
  target.z = center.z;
  pan(
    target,
    (insets.right - insets.left) / 2,
    (insets.bottom - top) / 2 + below / target.scale,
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
