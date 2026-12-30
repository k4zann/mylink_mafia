import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { Group, Mesh } from "three";
import { cellCenter, OFFICE, PLOT_HEIGHT, TEAM_CELLS } from "../layout";
import { buildingGeometry } from "../model/buildings";
import { bandGeometry, roundedRect } from "../model/geometry";
import {
  isIndoors,
  isKnownItem,
  itemGeometry,
  seatsGeometry,
  TURBINE,
  TURBINE_HEIGHT,
  turbineBladesGeometry,
} from "../model/items";
import { clayMaterial } from "../model/material";
import { officeGeometry, officeGlassGeometry } from "../model/office";
import { OWN, STATUS_OUTLINE } from "../model/palette";
import type { Runtime } from "../runtime";
import { useDisposed } from "./use-disposed";
import { springy, useRise } from "./use-rise";

type Props = {
  id: number;
  teamKey: string;
  level: number;
  status: keyof typeof STATUS_OUTLINE;
  /** Joined with a space: equal texts keep the geometry when data is loaded again. */
  items: string;
  awards: string;
  own: boolean;
  open: boolean;
  still: boolean;
  runtime: Runtime;
  onSelect?: (teamId: number) => void;
};

const OPENING = 0.75;
/** Buildings are drawn a little smaller than their blocks can hold. */
const SHELL_SIZE = 1.1;

const smooth = (share: number) => share * share * (3 - 2 * share);
const between = (value: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

const words = (text: string) => text.split(" ").filter(Boolean);

export function Building({
  id,
  teamKey,
  level,
  status,
  items,
  awards,
  own,
  open,
  still,
  runtime,
  onSelect,
}: Props) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const shell = useRef<Group>(null);
  const office = useRef<Group>(null);
  const progress = useRef(open ? 1 : 0);
  const drawn = useRef(-1);
  const center = cellCenter(TEAM_CELLS[teamKey]);

  const building = useMemo(
    () => buildingGeometry(teamKey, level),
    [teamKey, level],
  );
  const room = useMemo(() => officeGeometry(teamKey), [teamKey]);
  const glass = useMemo(officeGlassGeometry, []);
  const seats = useMemo(() => seatsGeometry(teamKey), [teamKey]);
  useDisposed(building.geometry);
  useDisposed(room);
  useDisposed(glass);
  useDisposed(seats);

  const storeys = useRef<Mesh>(null);
  useRise(storeys, runtime, still, level);

  useLayoutEffect(() => {
    runtime.roofs.set(teamKey, building.roof * SHELL_SIZE);
  }, [runtime, teamKey, building]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: new shapes and an opened roof need new shadows
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [gl, invalidate, building, items, awards, open]);

  useFrame((_, delta) => {
    const goal = open ? 1 : 0;
    const step = still ? 1 : Math.min(delta, 0.05) / OPENING;
    const left = goal - progress.current;
    progress.current += Math.sign(left) * Math.min(Math.abs(left), step);
    const now = progress.current;
    if (now === drawn.current || !shell.current || !office.current) return;
    drawn.current = now;
    runtime.openness.set(teamKey, now);

    // First the building sinks into the ground, then the room rises from it.
    const closed = 1 - smooth(between(now, 0, 0.55));
    const opened = between(now, 0.35, 1);
    shell.current.visible = closed > 0.01;
    shell.current.scale.set(
      SHELL_SIZE,
      SHELL_SIZE * Math.max(0.01, closed),
      SHELL_SIZE,
    );
    office.current.visible = opened > 0;
    office.current.scale.set(1, Math.max(0.01, springy(opened)), 1);
    gl.shadowMap.needsUpdate = true;
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect?.(id);
  };
  const has = words(`${items} ${awards}`).filter(isKnownItem);
  const height = open ? 0.3 : building.roof - 1.6;
  const outline = own || open ? OWN : STATUS_OUTLINE[status];

  return (
    <group position={[center.x, PLOT_HEIGHT, center.z]}>
      <group ref={shell}>
        <mesh
          ref={storeys}
          geometry={building.geometry}
          material={clayMaterial}
          castShadow
          receiveShadow
        />
      </group>
      <group ref={office} visible={false}>
        <mesh
          geometry={room}
          material={clayMaterial}
          castShadow
          receiveShadow
        />
        {!has.includes("tennis_table") && (
          <mesh
            geometry={seats}
            material={clayMaterial}
            castShadow
            receiveShadow
          />
        )}
        {has.filter(isIndoors).map((item) => (
          <Item key={item} team={teamKey} item={item} {...{ runtime, still }} />
        ))}
        <mesh geometry={glass} renderOrder={3}>
          <meshBasicMaterial
            color="#dbe8ff"
            transparent
            opacity={0.32}
            depthWrite={false}
          />
        </mesh>
      </group>
      {has
        .filter((item) => !isIndoors(item))
        .map((item) => (
          <Item key={item} team={teamKey} item={item} {...{ runtime, still }} />
        ))}
      {has.includes("best_idea") && <TurbineBlades still={still} />}
      {outline && <Outline color={outline} />}
      {onSelect && (
        // biome-ignore lint/a11y/noStaticElementInteractions: not an HTML element; labels are the accessible buttons
        <mesh
          visible={false}
          position={[0, height / 2, 0]}
          onClick={select}
          onPointerOver={showHand}
          onPointerOut={hideHand}
        >
          <boxGeometry args={[OFFICE * 2, height, OFFICE * 2]} />
        </mesh>
      )}
    </group>
  );
}

/** One thing a team has bought or was given. */
function Item({
  team,
  item,
  runtime,
  still,
}: {
  team: string;
  item: string;
  runtime: Runtime;
  still: boolean;
}) {
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(() => itemGeometry(team, item), [team, item]);
  useDisposed(geometry);
  useRise(mesh, runtime, still);
  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={clayMaterial}
      castShadow
      receiveShadow
    />
  );
}

export const showHand = () => {
  document.body.style.cursor = "pointer";
};
export const hideHand = () => {
  document.body.style.cursor = "";
};

const outlineGeometry = bandGeometry(roundedRect(10.5, 10.5, 2.15, 10), 0.24);

/** The coloured line around a block. */
function Outline({ color }: { color: string }) {
  return (
    <mesh geometry={outlineGeometry} position={[0, 0.022, 0]}>
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

function TurbineBlades({ still }: { still: boolean }) {
  const blades = useRef<Mesh>(null);
  const geometry = useMemo(turbineBladesGeometry, []);
  useDisposed(geometry);
  useFrame((_, delta) => {
    if (blades.current && !still) blades.current.rotation.z -= delta * 1.5;
  });
  return (
    <group
      position={[TURBINE[0] + 0.25, TURBINE_HEIGHT + 0.1, TURBINE[2] + 0.25]}
      rotation-y={Math.PI / 4}
    >
      <mesh ref={blades} geometry={geometry} material={clayMaterial} />
    </group>
  );
}
