"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { cn } from "@/lib/utils";
import { CharacterRig } from "./character-rig";
import {
  type CharacterLook,
  characterGeometry,
  lookKey,
} from "./model/character";
import { clayMaterial } from "./model/material";
import { Shapes } from "./model/shapes";
import { useDisposed } from "./parts/use-disposed";
import type { CharacterStageProps } from "./types";
import { useReducedMotion } from "./use-reduced-motion";
import { canDraw3D } from "./webgl";

/** The character on a round stage, turning a little from side to side. */
export function CharacterStage({ person, className }: CharacterStageProps) {
  const [supported] = useState(canDraw3D);
  const still = useReducedMotion();
  return (
    <div className={cn("relative", className)} aria-hidden="true">
      {supported && (
        <Canvas
          className="absolute! inset-0"
          flat
          shadows="percentage"
          dpr={[1, 2]}
          frameloop={still ? "demand" : "always"}
          camera={{ position: [0, 1.95, 6.6], fov: 26 }}
          gl={{ antialias: true, alpha: true }}
        >
          <Framing />
          <hemisphereLight args={["#ffffff", "#d6dcf2", 2.15]} />
          <directionalLight
            position={[2.4, 3.9, 5.2]}
            intensity={1.7}
            color="#fff6ea"
            castShadow
            shadow-mapSize={1024}
            shadow-radius={5}
            shadow-normalBias={0.03}
          >
            <orthographicCamera
              attach="shadow-camera"
              args={[-1.7, 1.7, 2.4, -1.7, 0.5, 14]}
            />
          </directionalLight>
          <Stage />
          <Actor person={person} still={still} />
        </Canvas>
      )}
    </div>
  );
}

/** The height at which the camera looks, and the width that has to fit. */
const MIDDLE = 0.7;
const STAGE_WIDTH = 2.2;

/** Keeps the whole stage visible in narrow boxes too. */
function Framing() {
  const camera = useThree((state) => state.camera);
  const width = useThree((state) => state.viewport.width);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    camera.lookAt(0, MIDDLE, 0);
    camera.zoom = Math.min(1, width / STAGE_WIDTH);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, width, invalidate]);
  return null;
}

function Stage() {
  const geometry = useMemo(() => {
    const s = new Shapes();
    s.cylinder(0.98, 0.18, [0, -0.38, 0], "#1f95f5", {
      steps: 96,
      bevel: 0.05,
    });
    s.cylinder(0.81, 0.22, [0, -0.22, 0], "#f5f3ef", {
      steps: 96,
      bevel: 0.05,
    });
    return s.build();
  }, []);
  useDisposed(geometry);
  return <mesh geometry={geometry} material={clayMaterial} receiveShadow />;
}

function Actor({ person, still }: { person: CharacterLook; still: boolean }) {
  const group = useRef<Group>(null);
  // Without the party hat, which would not fit under the picture's top.
  const look = { appearance: person.appearance, look: person.look };
  // biome-ignore lint/correctness/useExhaustiveDependencies: equal looks from newer data keep the geometry
  const geometry = useMemo(() => characterGeometry(look, 5), [lookKey(look)]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the rig stays when the clothes change
  const rig = useMemo(() => new CharacterRig(geometry, 1), []);
  useDisposed(geometry);
  useDisposed(rig);
  useLayoutEffect(() => {
    rig.mesh.geometry = geometry;
  }, [rig, geometry]);
  useEffect(() => {
    rig.mesh.castShadow = true;
    rig.mesh.receiveShadow = true;
  }, [rig]);

  useFrame(({ clock }, delta) => {
    const time = still ? 0 : clock.elapsedTime;
    if (group.current)
      group.current.rotation.y = -0.32 + Math.sin(time * 0.55) * 0.38;
    rig.animate("stand", 0, time, Math.min(delta, 0.05));
  });

  return (
    <group ref={group}>
      <primitive object={rig.mesh} />
    </group>
  );
}
