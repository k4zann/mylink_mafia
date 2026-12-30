import { useLayoutEffect, useRef } from "react";
import { type InstancedMesh, Object3D, PlaneGeometry } from "three";
import type { Triple } from "../model/shapes";

type Place = (index: number, at: Triple, turn?: number, scale?: Triple) => void;

/** A square lying on the ground, for soft spots of light and shadow. */
export const groundSquare = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

const stand = new Object3D();
const FULL_SIZE: Triple = [1, 1, 1];

export function placeInstance(
  mesh: InstancedMesh,
  index: number,
  at: Triple,
  turn = 0,
  scale: Triple = FULL_SIZE,
) {
  stand.position.set(at[0], at[1], at[2]);
  stand.rotation.set(0, turn, 0);
  stand.scale.set(scale[0], scale[1], scale[2]);
  stand.updateMatrix();
  mesh.setMatrixAt(index, stand.matrix);
}

/** A ref for an instanced mesh whose copies never move. */
export function useInstances(count: number, arrange: (place: Place) => void) {
  const ref = useRef<InstancedMesh>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the copies are placed once
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    arrange((index, at, turn, scale) =>
      placeInstance(mesh, index, at, turn, scale),
    );
    mesh.instanceMatrix.needsUpdate = true;
  }, [count]);
  return ref;
}
