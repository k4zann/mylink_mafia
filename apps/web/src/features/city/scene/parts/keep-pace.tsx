import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

const SLOW_FRAME = 1 / 42;
/** A longer pause means that the tab was hidden, not that the computer is slow. */
const PAUSE = 0.25;
const PATIENCE = 90;

/** Calls `onSlow` when this computer cannot draw the picture smoothly for a while. */
export function KeepPace({ onSlow }: { onSlow: () => void }) {
  const slowFrames = useRef(0);
  useFrame((_, delta) => {
    if (delta > PAUSE) return;
    const change = delta > SLOW_FRAME ? 1 : -2;
    slowFrames.current = Math.max(0, slowFrames.current + change);
    if (slowFrames.current < PATIENCE) return;
    slowFrames.current = 0;
    onSlow();
  });
  return null;
}
