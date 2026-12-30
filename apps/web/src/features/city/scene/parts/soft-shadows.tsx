import { useFrame } from "@react-three/fiber";
import { type RefObject, useMemo, useRef } from "react";
import type { InstancedMesh, MeshBasicMaterial } from "three";
import { nightUniform } from "../model/material";
import { spotTexture } from "../model/textures";
import { useDisposed } from "./use-disposed";
import { groundSquare } from "./use-instances";

/** The direction in which the sun stretches shadows. */
export const SHADOW_TURN = 0.38;

/**
 * Soft spots under things that move. Real shadows of them would mean drawing
 * the whole city's shadows again every frame.
 */
export function SoftShadows({
  ref,
  count,
}: {
  ref: RefObject<InstancedMesh | null>;
  count: number;
}) {
  const material = useRef<MeshBasicMaterial>(null);
  const texture = useMemo(spotTexture, []);
  useDisposed(texture);
  useFrame(() => {
    if (material.current)
      material.current.opacity = 0.42 + nightUniform.value * 0.2;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[groundSquare, undefined, count]}
      frustumCulled={false}
      renderOrder={1}
    >
      <meshBasicMaterial
        ref={material}
        map={texture}
        color="#3d5296"
        transparent
        opacity={0.42}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
