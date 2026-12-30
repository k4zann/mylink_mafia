import { useFrame } from "@react-three/fiber";
import { type RefObject, useLayoutEffect, useRef } from "react";
import type { Object3D } from "three";
import type { Runtime } from "../runtime";

const RISING = 0.9;
/** What is there from the beginning does not rise. */
const SETTLED = 2500;

/** Goes a little too far and comes back, like a toy put on a table. */
export const springy = (share: number) =>
  1 + 2.4 * (share - 1) ** 3 + 1.4 * (share - 1) ** 2;

/** Lets something new, such as a purchase, grow out of the ground once. */
export function useRise(
  ref: RefObject<Object3D | null>,
  runtime: Runtime,
  still: boolean,
  /** Another value means that something new was built. */
  version?: unknown,
) {
  const progress = useRef(1);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only something new rises
  useLayoutEffect(() => {
    if (!still && performance.now() - runtime.createdAt > SETTLED)
      progress.current = 0;
  }, [version]);
  useFrame(({ gl }, delta) => {
    if (progress.current >= 1 || !ref.current) return;
    progress.current = Math.min(
      1,
      progress.current + Math.min(delta, 0.05) / RISING,
    );
    ref.current.scale.y = Math.max(0.01, springy(progress.current));
    gl.shadowMap.needsUpdate = true;
  });
}
