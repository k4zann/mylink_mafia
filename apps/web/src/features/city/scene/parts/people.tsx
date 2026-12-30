import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type Group,
  type InstancedMesh,
  type Intersection,
  type Mesh,
  Mesh as MeshClass,
  type Raycaster,
} from "three";
import type { Person } from "../../api";
import { CharacterRig } from "../character-rig";
import { cachedCharacterGeometry } from "../model/character";
import { type Placement, placePeople } from "../placement";
import type { Runtime } from "../runtime";
import { Walker } from "../walker";
import { hideHand, showHand } from "./building";
import { Debut } from "./debut";
import { SHADOW_TURN, SoftShadows } from "./soft-shadows";
import { useDisposed } from "./use-disposed";
import { placeInstance } from "./use-instances";

type Props = {
  runtime: Runtime;
  people: Person[];
  teamKeys: Map<number, string>;
  celebration: boolean;
  viewerId: number | null;
  /** People appear in their places instead of walking there. */
  still: boolean;
  onSelect?: (personId: number) => void;
};

/** People are a little larger than life, so that faces can be read. */
const PERSON_SIZE = 1.06;
/** Seconds of joy before somebody with a new team goes there. */
const CHEER = 1.7;

const isVisible = (walker: Walker, runtime: Runtime) =>
  walker.office === null || (runtime.openness.get(walker.office) ?? 0) > 0.7;

export function People({
  runtime,
  people,
  teamKeys,
  celebration,
  viewerId,
  still,
  onSelect,
}: Props) {
  const invalidate = useThree((state) => state.invalidate);
  const placements = useRef(new Map<number, Placement>());
  const known = useRef(new Set<number>());
  const [newcomers, setNewcomers] = useState<number[]>([]);
  const endDebut = useCallback(
    (id: number) => setNewcomers((ids) => ids.filter((other) => other !== id)),
    [],
  );

  useEffect(() => {
    const next = placePeople({
      people,
      teamKeys,
      celebration,
      viewerId,
      previous: placements.current,
    });
    placements.current = next;
    const { walkers } = runtime;
    // Everybody is unknown at first, and nobody of them is a newcomer.
    const isFirst = known.current.size === 0;
    const glad: number[] = [];
    for (const [id, placement] of next) {
      const walker = walkers.get(id);
      if (walker) {
        const joinsTeam =
          walker.placement.teamId === null && placement.teamId !== null;
        walker.goTo(placement, still);
        if (joinsTeam && !still) {
          walker.cheer(CHEER);
          glad.push(id);
        }
        continue;
      }
      const created = new Walker(placement);
      walkers.set(id, created);
      if (isFirst || still || known.current.has(id)) continue;
      created.appear();
      glad.push(id);
    }
    if (glad.length > 0) setNewcomers((ids) => [...new Set([...ids, ...glad])]);
    for (const { id } of people) known.current.add(id);
    for (const id of walkers.keys()) if (!next.has(id)) walkers.delete(id);
    invalidate();
  }, [runtime, people, teamKeys, celebration, viewerId, still, invalidate]);

  return (
    <>
      {people.map((person) => (
        <Character
          key={person.id}
          runtime={runtime}
          id={person.id}
          still={still}
          onSelect={onSelect}
          hair={person.appearance.hair}
          hairColor={person.appearance.hair_color}
          skin={person.appearance.skin}
          outfit={person.look.outfit}
          accessory={person.look.accessory}
          color={person.look.color}
          occasion={person.occasion}
        />
      ))}
      <GroundShadows runtime={runtime} count={people.length} />
      {newcomers.map((id) => (
        <Debut key={id} id={id} runtime={runtime} onEnd={endDebut} />
      ))}
    </>
  );
}

type CharacterProps = {
  runtime: Runtime;
  id: number;
  still: boolean;
  onSelect?: (personId: number) => void;
  hair: Person["appearance"]["hair"];
  hairColor: string;
  skin: string;
  outfit: string;
  accessory: string;
  color: string;
  occasion: Person["occasion"];
};

/** Takes plain texts, so new but equal data does not touch it. */
const Character = memo(function Character({
  runtime,
  id,
  still,
  onSelect,
  hair,
  hairColor,
  skin,
  outfit,
  accessory,
  color,
  occasion,
}: CharacterProps) {
  const group = useRef<Group>(null);
  const geometry = useMemo(
    () =>
      cachedCharacterGeometry({
        appearance: { hair, hair_color: hairColor, skin },
        look: { outfit, accessory, color },
        occasion,
      }),
    [hair, hairColor, skin, outfit, accessory, color, occasion],
  );
  // The rig stays when the clothes change, so the person does not lose a step.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  const rig = useMemo(() => new CharacterRig(geometry, id), [id]);
  useDisposed(rig);
  useEffect(() => {
    rig.mesh.geometry = geometry;
  }, [rig, geometry]);

  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    const walker = runtime.walkers.get(id);
    const step = Math.min(delta, 0.05);
    if (walker) {
      // Real time, so that a slow computer does not make walks longer.
      if (still) walker.arrive();
      else walker.update(Math.min(delta, 0.25));
      const goal = isVisible(walker, runtime) ? 1 : 0;
      walker.presence = still
        ? goal
        : walker.presence +
          (goal - walker.presence) * (1 - Math.exp(-step * 12));
    }
    const visible = walker !== undefined && walker.size > 0.02;
    group.current.visible = visible;
    if (!visible) return;
    group.current.position.set(walker.x, walker.y, walker.z);
    group.current.rotation.y = walker.face;
    group.current.scale.setScalar(PERSON_SIZE * walker.size);
    rig.animate(
      walker.pose,
      walker.pace,
      still ? 0 : clock.elapsedTime,
      still ? 1 : step,
    );
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect?.(id);
  };

  return (
    <group ref={group} visible={false}>
      <primitive object={rig.mesh} raycast={ignoreRays} />
      {onSelect && (
        // biome-ignore lint/a11y/noStaticElementInteractions: not an HTML element; labels are the accessible buttons
        <mesh
          visible={false}
          position={[0, 0.9, 0]}
          raycast={hitWhenShown}
          onClick={select}
          onPointerOver={showHand}
          onPointerOut={hideHand}
        >
          <boxGeometry args={[0.85, 1.9, 0.8]} />
        </mesh>
      )}
    </group>
  );
});

const ignoreRays = () => null;

/** three.js also hits hidden things, such as people in a closed building. */
function hitWhenShown(this: Mesh, ray: Raycaster, hits: Intersection[]) {
  if (this.parent?.visible) MeshClass.prototype.raycast.call(this, ray, hits);
}

/** Soft spots under people. Real shadows would have to be drawn again every frame. */
function GroundShadows({
  runtime,
  count,
}: {
  runtime: Runtime;
  count: number;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const at = useMemo<[number, number, number]>(() => [0, 0, 0], []);
  const size = useMemo<[number, number, number]>(() => [1, 1, 1], []);

  useFrame(() => {
    if (!mesh.current) return;
    let index = 0;
    for (const walker of runtime.walkers.values()) {
      if (walker.size < 0.02 || index >= count) continue;
      at[0] = walker.x - 0.32;
      at[1] = walker.y + 0.035;
      at[2] = walker.z + 0.14;
      size[0] = 1.75 * walker.size;
      size[2] = 0.95 * walker.size;
      placeInstance(mesh.current, index++, at, SHADOW_TURN, size);
    }
    mesh.current.count = index;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <SoftShadows ref={mesh} count={Math.max(1, count)} />;
}
