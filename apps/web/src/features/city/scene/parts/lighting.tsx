import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  type DirectionalLight,
  type HemisphereLight,
  type MeshBasicMaterial,
} from "three";
import { PLOT_HEIGHT, placeCenter } from "../layout";
import { nightUniform } from "../model/material";
import { LAMPS } from "../model/terrain";
import { spotTexture } from "../model/textures";
import { groundSquare, useInstances } from "./use-instances";

type Mood = {
  background: Color;
  sun: Color;
  sunPower: number;
  sky: Color;
  ground: Color;
  skyPower: number;
};

const DAY: Mood = {
  background: new Color("#dfe6fa"),
  sun: new Color("#fff0dc"),
  sunPower: 2.15,
  sky: new Color("#d6e1ff"),
  ground: new Color("#9fb4ee"),
  skyPower: 1.82,
};

const NIGHT: Mood = {
  background: new Color("#14235a"),
  sun: new Color("#8fabff"),
  sunPower: 0.36,
  sky: new Color("#4361c2"),
  ground: new Color("#16245f"),
  skyPower: 0.74,
};

/** Pools of light under the lamps, and wide ones where people meet. */
const LIGHTS = [
  ...LAMPS.map((lamp) => ({ ...lamp, size: 5 })),
  { ...placeCenter("square"), size: 13 },
  { ...placeCenter("cafe"), size: 11 },
];

const SUN_AT = [46, 74, -18] as const;
const SHADOW_REACH = 56;

/** Daylight or moonlight, and everything between them while the button is pressed. */
export function Lighting({ night, still }: { night: boolean; still: boolean }) {
  const scene = useThree((state) => state.scene);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const sun = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  const pools = useRef<MeshBasicMaterial>(null);
  const amount = useRef(night ? 1 : 0);
  const shown = useRef(-1);
  const background = useMemo(() => new Color(), []);
  const texture = useMemo(spotTexture, []);
  const lampPools = useInstances(LIGHTS.length, (place) =>
    LIGHTS.forEach(({ x, z, size }, index) => {
      place(index, [x, PLOT_HEIGHT + 0.12, z], 0, [size, 1, size]);
    }),
  );

  useEffect(() => {
    scene.background = background;
    // Nothing big moves, so shadows are drawn again only when something is built.
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      scene.background = null;
      nightUniform.value = 0;
      texture.dispose();
    };
  }, [scene, gl, background, texture]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a still picture is drawn again when the night begins or ends
  useEffect(() => invalidate(), [night, invalidate]);

  useFrame((_, delta) => {
    const goal = night ? 1 : 0;
    const left = goal - amount.current;
    amount.current =
      still || Math.abs(left) < 0.002
        ? goal
        : amount.current + left * (1 - Math.exp(-Math.min(delta, 0.05) * 3.2));
    const share = amount.current;
    if (share === shown.current || !sun.current || !sky.current) return;
    shown.current = share;
    nightUniform.value = share;
    background.lerpColors(DAY.background, NIGHT.background, share);
    sun.current.color.lerpColors(DAY.sun, NIGHT.sun, share);
    sun.current.intensity =
      DAY.sunPower + (NIGHT.sunPower - DAY.sunPower) * share;
    sky.current.color.lerpColors(DAY.sky, NIGHT.sky, share);
    sky.current.groundColor.lerpColors(DAY.ground, NIGHT.ground, share);
    sky.current.intensity =
      DAY.skyPower + (NIGHT.skyPower - DAY.skyPower) * share;
    if (pools.current) pools.current.opacity = share * 0.4;
  });

  return (
    <>
      <hemisphereLight ref={sky} />
      <directionalLight
        ref={sun}
        position={SUN_AT}
        castShadow
        shadow-mapSize={still ? 2048 : 4096}
        shadow-radius={2.4}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[
            -SHADOW_REACH,
            SHADOW_REACH,
            SHADOW_REACH,
            -SHADOW_REACH,
            10,
            190,
          ]}
        />
      </directionalLight>
      <instancedMesh
        ref={lampPools}
        args={[groundSquare, undefined, LIGHTS.length]}
        frustumCulled={false}
      >
        <meshBasicMaterial
          ref={pools}
          map={texture}
          color="#ffc67a"
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </instancedMesh>
    </>
  );
}
