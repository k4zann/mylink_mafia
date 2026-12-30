import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { Fragment, useEffect, useMemo, useRef } from "react";
import type { BufferGeometry, Group, InstancedMesh, Mesh } from "three";
import { cellCenter, PLACE_CELLS, PLACES, PLOT, PLOT_HEIGHT } from "../layout";
import { clayMaterial } from "../model/material";
import { CLAY } from "../model/palette";
import {
  balloonGeometry,
  buildingSiteGeometry,
  cabinGeometry,
  cloudGeometry,
  goldenArchGeometry,
  monumentGeometry,
  newDistrictGeometry,
  partyGeometry,
  placesGeometry,
  WHEEL,
  wheelGeometry,
} from "../model/places";
import { terrainGeometry } from "../model/terrain";
import { leadersTexture } from "../model/textures";
import type { Runtime } from "../runtime";
import type { PlaceKey } from "../types";
import { hideHand, showHand } from "./building";
import { useDisposed } from "./use-disposed";
import { placeInstance } from "./use-instances";
import { useRise } from "./use-rise";

const SQUARE = cellCenter(PLACE_CELLS.square[0]);
const DISTRICT = cellCenter(PLACE_CELLS.new_district[0]);

/** Builds a geometry once and redraws the shadows, which are not updated every frame. */
function useBuilt(create: () => BufferGeometry, key: unknown = null) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for what `create` reads
  const geometry = useMemo(create, [key]);
  useDisposed(geometry);
  // biome-ignore lint/correctness/useExhaustiveDependencies: new shapes need new shadows
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
    invalidate();
    return () => {
      gl.shadowMap.needsUpdate = true;
    };
  }, [gl, invalidate, geometry]);
  return geometry;
}

type At = readonly [x: number, y: number, z: number];

function Built({
  create,
  at,
  version,
  runtime,
  still,
}: {
  runtime: Runtime;
  still: boolean;
  create: () => BufferGeometry;
  at?: At;
  /** Another value builds the shape again. */
  version?: unknown;
}) {
  const mesh = useRef<Mesh>(null);
  const geometry = useBuilt(create, version);
  useRise(mesh, runtime, still, version);
  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={clayMaterial}
      position={at}
      castShadow
      receiveShadow
    />
  );
}

const inSquare: At = [SQUARE.x, PLOT_HEIGHT, SQUARE.z];
const inDistrict: At = [DISTRICT.x, PLOT_HEIGHT, DISTRICT.z];

/** The island with its shared places, and what company awards add to them. */
export function Landmarks({
  awards,
  leaders,
  still,
  runtime,
  onSelectPlace,
}: {
  runtime: Runtime;
  /** Award keys joined with a space. */
  awards: string;
  leaders: { name: string; score: number }[];
  still: boolean;
  onSelectPlace?: (place: PlaceKey) => void;
}) {
  const scene = { runtime, still };
  const received = awards.split(" ");
  const sevenYears = received.includes("seven_years");
  return (
    <>
      <Built {...scene} create={terrainGeometry} />
      <Built {...scene} create={placesGeometry} />
      <Built
        {...scene}
        create={() => monumentGeometry(sevenYears)}
        version={sevenYears}
        at={inSquare}
      />
      <LeadersBoard leaders={leaders} />
      {received.includes("record_year") && (
        <Built {...scene} create={goldenArchGeometry} at={inSquare} />
      )}
      {received.includes("team_spirit") && (
        <Built {...scene} create={partyGeometry} at={inSquare} />
      )}
      {received.includes("fifty_people") ? (
        <NewDistrict {...scene} />
      ) : (
        <Built {...scene} create={buildingSiteGeometry} at={inDistrict} />
      )}
      <Sky still={still} runtime={runtime} />
      {onSelectPlace && <PlaceTargets onSelect={onSelectPlace} />}
    </>
  );
}

function PlaceTargets({ onSelect }: { onSelect: (place: PlaceKey) => void }) {
  return PLACES.map((place) => (
    <Fragment key={place}>
      {PLACE_CELLS[place].map((cell) => {
        const { x, z } = cellCenter(cell);
        return (
          // biome-ignore lint/a11y/noStaticElementInteractions: not an HTML element; labels are the accessible buttons
          <mesh
            key={cell.join()}
            visible={false}
            position={[x, PLOT_HEIGHT, z]}
            onClick={(event: ThreeEvent<MouseEvent>) => {
              event.stopPropagation();
              onSelect(place);
            }}
            onPointerOver={showHand}
            onPointerOut={hideHand}
          >
            <boxGeometry args={[PLOT * 2, 0.5, PLOT * 2]} />
          </mesh>
        );
      })}
    </Fragment>
  ));
}

const BOARD: At = [SQUARE.x + 3.8, PLOT_HEIGHT, SQUARE.z - 3.8];

/** The three best teams of the week on a board in the square. */
function LeadersBoard({
  leaders,
}: {
  leaders: { name: string; score: number }[];
}) {
  const invalidate = useThree((state) => state.invalidate);
  const text = JSON.stringify(leaders);
  const texture = useMemo(() => leadersTexture(JSON.parse(text)), [text]);
  useDisposed(texture);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a still picture is drawn again with new leaders
  useEffect(() => invalidate(), [invalidate, texture]);
  if (leaders.length === 0) return null;
  return (
    <group position={BOARD} rotation-y={Math.PI / 4} scale={1.12}>
      {[-1.15, 1.15].map((x) => (
        <mesh key={x} position={[x, 0.75, -0.04]} castShadow>
          <boxGeometry args={[0.1, 1.5, 0.1]} />
          <meshLambertMaterial color={CLAY.deep} />
        </mesh>
      ))}
      <mesh position={[0, 2.2, -0.02]} castShadow>
        <boxGeometry args={[2.95, 2.25, 0.14]} />
        <meshLambertMaterial color={CLAY.navy} />
      </mesh>
      <mesh position={[0, 2.2, 0.06]}>
        <planeGeometry args={[2.75, 2.06]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  );
}

function NewDistrict(scene: { runtime: Runtime; still: boolean }) {
  const { still } = scene;
  const wheel = useRef<Group>(null);
  const cabins = useRef<InstancedMesh>(null);
  const turned = useRef(0);
  const at = useMemo<[number, number, number]>(() => [0, 0, 0], []);
  const ring = useBuilt(wheelGeometry);
  const cabin = useBuilt(cabinGeometry);

  useFrame((_, delta) => {
    if (!wheel.current || !cabins.current) return;
    if (!still) turned.current += Math.min(delta, 0.05) * 0.16;
    wheel.current.rotation.z = -turned.current;
    for (let index = 0; index < WHEEL.cabins; index++) {
      const angle = turned.current + (index / WHEEL.cabins) * Math.PI * 2;
      at[0] = Math.sin(angle) * WHEEL.radius;
      at[1] = Math.cos(angle) * WHEEL.radius;
      placeInstance(cabins.current, index, at);
    }
    cabins.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <Built {...scene} create={newDistrictGeometry} at={inDistrict} />
      <group
        position={[
          DISTRICT.x - 0.6,
          PLOT_HEIGHT + WHEEL.height + 0.2,
          DISTRICT.z - 0.6,
        ]}
        rotation-y={Math.PI / 4}
      >
        <group ref={wheel}>
          <mesh geometry={ring} material={clayMaterial} />
        </group>
        <instancedMesh
          ref={cabins}
          args={[cabin, clayMaterial, WHEEL.cabins]}
          frustumCulled={false}
        />
      </group>
    </>
  );
}

const CLOUDS: { at: At; size: number }[] = [
  { at: [-37, 9, 9], size: 1.35 },
  { at: [-30, 11, 17], size: 0.9 },
  { at: [10, 12, -36], size: 1.3 },
  { at: [18, 10, -31], size: 0.95 },
  { at: [38, 9, -30], size: 1.05 },
];

/** Clouds would hide what the camera looks at up close, so they shrink away. */
const cloudSize = (pixelsPerUnit: number) =>
  Math.min(1, Math.max(0.001, (34 - pixelsPerUnit) / 12));

function Sky({ still, runtime }: { still: boolean; runtime: Runtime }) {
  const clouds = useRef<InstancedMesh>(null);
  const balloon = useRef<Group>(null);
  const at = useMemo<[number, number, number]>(() => [0, 0, 0], []);
  const size = useMemo<[number, number, number]>(() => [1, 1, 1], []);
  const cloud = useBuilt(cloudGeometry);
  const envelope = useBuilt(balloonGeometry);

  useFrame(({ clock }) => {
    const time = still ? 0 : clock.elapsedTime;
    if (clouds.current) {
      const shown = cloudSize(1 / runtime.view.scale);
      CLOUDS.forEach((item, index) => {
        const drift = Math.sin(time * 0.07 + index * 2) * 2.4;
        at[0] = item.at[0] + drift;
        at[1] = item.at[1];
        at[2] = item.at[2] - drift;
        size.fill(item.size * shown);
        placeInstance(clouds.current as InstancedMesh, index, at, 0.7, size);
      });
      clouds.current.instanceMatrix.needsUpdate = true;
    }
    if (balloon.current)
      balloon.current.position.set(
        -8 + Math.sin(time * 0.11) * 1.8,
        15.5 + Math.sin(time * 0.5) * 0.5,
        -31 + Math.cos(time * 0.09) * 1.2,
      );
  });

  return (
    <>
      <instancedMesh
        ref={clouds}
        args={[cloud, clayMaterial, CLOUDS.length]}
        frustumCulled={false}
      />
      <group ref={balloon} scale={0.95}>
        <mesh geometry={envelope} material={clayMaterial} />
      </group>
    </>
  );
}
