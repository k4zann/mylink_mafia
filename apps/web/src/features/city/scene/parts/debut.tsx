import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, InstancedMesh, MeshBasicMaterial } from "three";
import { DEBUT_LENGTH, debutGlow } from "../debut";
import { TOY } from "../model/palette";
import type { Runtime } from "../runtime";
import { placeInstance } from "./use-instances";

const SPARKLES = 12;
/** Nobody is looking at a person who stays in a closed building this long. */
const PATIENCE = 8;

/** A soft ring and sparkles around somebody who has just joined the city or a team. */
export function Debut({
  id,
  runtime,
  onEnd,
}: {
  id: number;
  runtime: Runtime;
  onEnd: (id: number) => void;
}) {
  const group = useRef<Group>(null);
  const ring = useRef<MeshBasicMaterial>(null);
  const sparkles = useRef<InstancedMesh>(null);
  const waited = useRef(0);
  const at = useMemo<[number, number, number]>(() => [0, 0, 0], []);
  const size = useMemo<[number, number, number]>(() => [1, 1, 1], []);

  useFrame((_, delta) => {
    const walker = runtime.walkers.get(id);
    waited.current += delta;
    const isSeen = walker !== undefined && walker.presence > 0.5;
    const isOver =
      !walker ||
      walker.debut === null ||
      walker.debut > DEBUT_LENGTH ||
      (!isSeen && waited.current > PATIENCE);
    if (isOver) {
      if (walker) walker.debut = null;
      onEnd(id);
      return;
    }
    if (!isSeen || walker.debut === null) return;
    walker.debut += Math.min(delta, 0.05);

    const share = debutGlow(walker.debut);
    if (!group.current || !ring.current || !sparkles.current) return;
    group.current.visible = share > 0;
    group.current.position.set(walker.x, walker.y + 0.05, walker.z);
    const reach = 1 - (1 - share) ** 3;
    ring.current.opacity = 0.75 * (1 - share) ** 1.5;
    group.current.children[0].scale.setScalar(0.3 + reach * 1.15);
    for (let index = 0; index < SPARKLES; index++) {
      const angle = (index / SPARKLES) * Math.PI * 2;
      const high = index % 2 ? 1.9 : 1.3;
      at[0] = Math.sin(angle) * reach * 1.05;
      at[1] = 0.3 + reach * high - share * share * 0.7;
      at[2] = Math.cos(angle) * reach * 1.05;
      size.fill(0.07 * Math.sin(Math.min(1, share * 1.15) * Math.PI));
      placeInstance(sparkles.current, index, at, angle, size);
    }
    sparkles.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group} visible={false}>
      <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
        <ringGeometry args={[0.8, 1, 48]} />
        <meshBasicMaterial
          ref={ring}
          color={TOY.blue}
          transparent
          depthWrite={false}
        />
      </mesh>
      <instancedMesh
        ref={sparkles}
        args={[undefined, undefined, SPARKLES]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color={TOY.yellow} />
      </instancedMesh>
    </group>
  );
}
