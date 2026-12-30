import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useRef } from "react";
import {
  clampView,
  frameOf,
  type Insets,
  viewOf,
  WHOLE_CITY,
  zoomAt,
} from "../camera";
import { COS, pan, type Runtime, SIN, type View } from "../runtime";
import type { SceneControls, SceneFocus } from "../types";

const DISTANCE = 150;
const FLIGHT = 1.15;
const DRAG_THRESHOLD = 6;

const ease = (share: number) =>
  share < 0.5 ? 4 * share ** 3 : 1 - (-2 * share + 2) ** 3 / 2;

const focusKey = (focus: SceneFocus | null) =>
  focus ? JSON.stringify(focus) : "whole";

type Props = {
  runtime: Runtime;
  focus: SceneFocus | null;
  teamKeys: Map<number, string>;
  insets: Insets;
  /** Moves the camera at once instead of flying. */
  still: boolean;
  interactive: boolean;
  /** Dragging and zooming work everywhere in this element, labels included. */
  surface: RefObject<HTMLDivElement | null>;
  onReady?: (controls: SceneControls) => void;
};

export function CameraRig({
  runtime,
  focus,
  teamKeys,
  insets,
  still,
  interactive,
  surface,
  onReady,
}: Props) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const latest = useRef({ focus, teamKeys, insets, still });
  latest.current = { focus, teamKeys, insets, still };

  // `goal` is where the camera wants to be. While it follows the focus the goal
  // is worked out every frame, because people walk and panels open.
  const motion = useRef({
    follows: true,
    wholeCity: false,
    goal: { ...runtime.view } as View,
    from: { ...runtime.view } as View,
    flight: 1,
    placed: false,
    /** What the frame is around: nothing yet, a building or a person outdoors. */
    around: "",
  });

  const key = focusKey(focus);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only another focus starts a flight; repeated data does not
  useEffect(() => {
    const state = motion.current;
    state.follows = true;
    state.wholeCity = false;
    if (state.placed) {
      state.from = { ...runtime.view };
      state.flight = 0;
    }
    invalidate();
  }, [key]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a still picture is drawn again when the free part changes
  useEffect(
    () => invalidate(),
    [insets.top, insets.right, insets.bottom, insets.left],
  );

  const ready = useRef(onReady);
  ready.current = onReady;
  useEffect(() => {
    const takeOver = () => {
      const state = motion.current;
      if (state.follows) Object.assign(state.goal, runtime.view);
      state.follows = false;
      state.flight = 1;
      return state.goal;
    };
    const farthest = () => {
      const view = { ...runtime.view };
      return (
        viewOf(WHOLE_CITY, runtime, latest.current.insets, view).scale * 1.2
      );
    };
    const zoomBy = (factor: number) => {
      const { insets: covered } = latest.current;
      const goal = takeOver();
      zoomAt(
        goal,
        factor,
        (covered.left - covered.right) / 2,
        (covered.top - covered.bottom) / 2,
        farthest(),
      );
      clampView(goal, runtime);
      invalidate();
    };
    ready.current?.({
      zoomIn: () => zoomBy(1.5),
      zoomOut: () => zoomBy(1 / 1.5),
      showAll: () => {
        const state = motion.current;
        state.follows = true;
        state.wholeCity = true;
        state.from = { ...runtime.view };
        state.flight = 0;
        invalidate();
      },
    });

    const element = surface.current;
    if (!interactive || !element) return;

    const fingers = new Map<number, { x: number; y: number }>();
    let travelled = 0;
    let dragged = false;

    const down = (event: PointerEvent) => {
      if (event.button > 0) return;
      if (fingers.size === 0) {
        travelled = 0;
        dragged = false;
      }
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    };
    const move = (event: PointerEvent) => {
      const finger = fingers.get(event.pointerId);
      if (!finger) return;
      const right = event.clientX - finger.x;
      const downwards = event.clientY - finger.y;
      travelled += Math.hypot(right, downwards);
      if (!dragged && travelled < DRAG_THRESHOLD) return;
      if (!dragged) {
        dragged = true;
        element.dataset.dragging = "";
        // Taken only now, because a captured pointer clicks nothing.
        element.setPointerCapture(event.pointerId);
      }
      const goal = takeOver();
      const [first, second] = [...fingers.values()];
      const apart =
        second && Math.hypot(first.x - second.x, first.y - second.y);
      const share = 1 / fingers.size;
      finger.x = event.clientX;
      finger.y = event.clientY;
      pan(goal, -right * share, -downwards * share, goal.scale);
      if (apart) {
        const bounds = element.getBoundingClientRect();
        const now = Math.hypot(first.x - second.x, first.y - second.y);
        zoomAt(
          goal,
          now / apart,
          (first.x + second.x) / 2 - bounds.left - bounds.width / 2,
          (first.y + second.y) / 2 - bounds.top - bounds.height / 2,
          farthest(),
        );
      }
      clampView(goal, runtime);
      invalidate();
    };
    const up = (event: PointerEvent) => {
      fingers.delete(event.pointerId);
      if (fingers.size === 0) delete element.dataset.dragging;
    };
    // Letting go after a drag also sends a click, which must select nothing.
    const click = (event: MouseEvent) => {
      if (!dragged || event.detail === 0) return;
      event.stopPropagation();
      event.preventDefault();
      dragged = false;
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const lines = event.deltaMode === 1 ? 24 : 1;
      const speed = event.ctrlKey ? 0.011 : 0.0019;
      const amount = Math.max(-240, Math.min(240, event.deltaY * lines));
      const bounds = element.getBoundingClientRect();
      const goal = takeOver();
      zoomAt(
        goal,
        Math.exp(-amount * speed),
        event.clientX - bounds.left - bounds.width / 2,
        event.clientY - bounds.top - bounds.height / 2,
        farthest(),
      );
      clampView(goal, runtime);
      invalidate();
    };

    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);
    element.addEventListener("click", click, { capture: true });
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
      element.removeEventListener("click", click, { capture: true });
      element.removeEventListener("wheel", wheel);
    };
  }, [runtime, interactive, surface, invalidate]);

  useFrame(({ size }, delta) => {
    const state = motion.current;
    const { view } = runtime;
    const now = latest.current;
    runtime.width = size.width;
    runtime.height = size.height;

    if (state.follows) {
      const frame = state.wholeCity
        ? WHOLE_CITY
        : frameOf(now.focus, now.teamKeys, (id) => runtime.walkers.get(id));
      if (frame) viewOf(frame, size, now.insets, state.goal);
      else if (!state.placed) viewOf(WHOLE_CITY, size, now.insets, state.goal);

      // The person may appear later than the focus, or go into a building.
      const around =
        now.focus?.kind === "person" && !state.wholeCity
          ? frame
            ? (runtime.walkers.get(now.focus.personId)?.office ?? "outdoors")
            : "nobody"
          : "";
      if (around !== state.around) {
        if (state.around && around && state.flight === 1) {
          state.from = { ...view };
          state.flight = 0;
        }
        state.around = around;
      }
    }
    if (!state.placed || now.still) {
      Object.assign(view, state.goal);
      state.placed = true;
      state.flight = 1;
    } else if (state.flight < 1) {
      state.flight = Math.min(1, state.flight + Math.min(delta, 0.05) / FLIGHT);
      mix(view, state.from, state.goal, ease(state.flight));
    } else {
      const speed = state.follows ? 7 : 20;
      mix(view, view, state.goal, 1 - Math.exp(-delta * speed));
    }

    const flat = (DISTANCE * COS) / Math.SQRT2;
    camera.position.set(view.x + flat, DISTANCE * SIN, view.z + flat);
    camera.lookAt(view.x, 0, view.z);
    camera.zoom = 1 / view.scale;
    camera.updateProjectionMatrix();
  });

  return null;
}

function mix(target: View, from: View, to: View, share: number) {
  target.x = from.x + (to.x - from.x) * share;
  target.z = from.z + (to.z - from.z) * share;
  target.scale = from.scale + (to.scale - from.scale) * share;
}
