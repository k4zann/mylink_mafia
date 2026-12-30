import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  ShaderMaterial,
} from "three";
import { cellCenter, PLACE_CELLS, PLOT_HEIGHT } from "../layout";
import { TOY } from "../model/palette";
import { seededRandom } from "../model/random";
import type { Runtime } from "../runtime";
import { useDisposed } from "./use-disposed";

const SQUARE = cellCenter(PLACE_CELLS.square[0]);
const PARK = cellCenter(PLACE_CELLS.park[0]);
const COLORS = [
  TOY.blue,
  TOY.coral,
  TOY.yellow,
  TOY.green,
  TOY.purple,
  "#ffffff",
].map((color) => new Color(color));

const LOOP = 6;
const PIECES = 420;

/** Every piece knows its own way down, so the processor has nothing to do. */
function createConfetti() {
  const random = seededRandom(21);
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const positions = new Float32Array(PIECES * 12);
  const starts = new Float32Array(PIECES * 16);
  const colors = new Float32Array(PIECES * 12);
  const indices: number[] = [];
  for (let piece = 0; piece < PIECES; piece++) {
    const angle = random() * Math.PI * 2;
    const reach = Math.sqrt(random()) * 6.2;
    const start = [
      Math.cos(angle) * reach,
      Math.sin(angle) * reach,
      random(),
      random(),
    ];
    corners.forEach(([x, y], corner) => {
      const vertex = piece * 4 + corner;
      positions.set([x * 0.11, y * 0.07, 0], vertex * 3);
      starts.set(start, vertex * 4);
      COLORS[piece % COLORS.length].toArray(colors, vertex * 3);
    });
    const first = piece * 4;
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("start", new BufferAttribute(starts, 4));
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

const createConfettiMaterial = () =>
  new ShaderMaterial({
    side: DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 start;
      attribute vec3 color;
      uniform float uTime;
      varying vec3 vColor;
      mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
      void main() {
        float age = fract(uTime / ${LOOP.toFixed(1)} + start.z);
        // A piece appears only once the celebration is old enough for its place on the way.
        float begun = step(start.z * ${LOOP.toFixed(1)} - ${LOOP.toFixed(1)}, uTime - age * ${LOOP.toFixed(1)});
        vec3 piece = position * (0.75 + start.w * 0.6);
        piece.yz *= turn(uTime * (3.0 + start.w * 5.0) + start.z * 40.0);
        piece.xz *= turn(uTime * (1.0 + start.w * 2.0) + start.w * 40.0);
        float burst = 1.0 - exp(-age * 9.0);
        vec3 at = vec3(start.x * burst, 0.0, start.y * burst);
        at.y = max(0.05, 1.6 + 7.4 * burst - age * 10.5 + start.w);
        at.x += sin(uTime * 1.7 + start.w * 30.0) * 0.35 * age;
        at.z += cos(uTime * 1.3 + start.z * 30.0) * 0.35 * age;
        piece *= begun * (1.0 - smoothstep(0.93, 1.0, age));
        vColor = color * (0.86 + 0.14 * sin(uTime * 6.0 + start.w * 20.0));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(at + piece, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        gl_FragColor = vec4(vColor, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

export function Confetti() {
  const geometry = useMemo(createConfetti, []);
  const material = useMemo(createConfettiMaterial, []);
  useDisposed(geometry);
  useDisposed(material);
  useFrame((_, delta) => {
    material.uniforms.uTime.value += Math.min(delta, 0.05);
  });
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={[SQUARE.x, PLOT_HEIGHT, SQUARE.z]}
      frustumCulled={false}
    />
  );
}

type Spray = {
  bursts: { x: number; y: number; z: number; color: Color; delay: number }[];
  sparks: number;
  reach: number;
  fall: number;
  period: number;
  size: number;
};

function createSpray({ bursts, sparks }: Spray) {
  const random = seededRandom(9);
  const count = bursts.length * sparks;
  const positions = new Float32Array(count * 3);
  const ways = new Float32Array(count * 4);
  const colors = new Float32Array(count * 3);
  bursts.forEach(({ x, y, z, color, delay }, burst) => {
    for (let spark = 0; spark < sparks; spark++) {
      const index = burst * sparks + spark;
      const up = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const flat = Math.sqrt(1 - up * up);
      const power = 0.75 + random() * 0.25;
      positions.set([x, y, z], index * 3);
      ways.set(
        [
          Math.cos(angle) * flat * power,
          up * power,
          Math.sin(angle) * flat * power,
          delay,
        ],
        index * 4,
      );
      color.toArray(colors, index * 3);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("way", new BufferAttribute(ways, 4));
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}

const createSprayMaterial = ({ reach, fall, period, size }: Spray) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPixels: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec4 way;
      attribute vec3 color;
      uniform float uTime;
      uniform float uPixels;
      varying vec4 vColor;
      void main() {
        float age = fract(uTime / ${period.toFixed(2)} - way.w);
        float life = clamp(age * ${period.toFixed(2)} / 1.7, 0.0, 1.0);
        vec3 at = position + way.xyz * ${reach.toFixed(2)} * (1.0 - exp(-life * 4.5));
        at.y -= ${fall.toFixed(2)} * life * life;
        float shown = step(life, 0.999) * step(way.w * ${period.toFixed(2)}, uTime);
        vColor = vec4(color, shown * (1.0 - life * life));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
        gl_PointSize = shown * ${size.toFixed(2)} * uPixels * (1.0 - life * 0.6);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec4 vColor;
      void main() {
        float edge = 1.0 - smoothstep(0.3, 0.5, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(vColor.rgb, vColor.a * edge);
        #include <colorspace_fragment>
      }
    `,
  });

function Sparks({ spray, runtime }: { spray: Spray; runtime: Runtime }) {
  const geometry = useMemo(() => createSpray(spray), [spray]);
  const material = useMemo(() => createSprayMaterial(spray), [spray]);
  useDisposed(geometry);
  useDisposed(material);
  const time = useRef(0);
  useFrame(({ viewport }, delta) => {
    time.current += Math.min(delta, 0.05);
    material.uniforms.uTime.value = time.current;
    material.uniforms.uPixels.value = viewport.dpr / runtime.view.scale;
  });
  return (
    <points geometry={geometry} material={material} frustumCulled={false} />
  );
}

const FIREWORKS: Spray = {
  bursts: [
    [-4, 10.5, -3, TOY.gold, 0],
    [3, 12.5, -5, TOY.coral, 0.13],
    [-6, 13, -7, TOY.blue, 0.24],
    [2, 9.5, -1, TOY.purple, 0.42],
    [-2, 13.5, -6, TOY.gold, 0.53],
    [5, 11, -4, TOY.green, 0.68],
  ].map(([x, y, z, color, delay]) => ({
    x: SQUARE.x + Number(x),
    y: Number(y),
    z: SQUARE.z + Number(z),
    color: new Color(color as string),
    delay: Number(delay),
  })),
  sparks: 110,
  reach: 3.4,
  fall: 1.7,
  period: 7,
  size: 0.19,
};

export const Fireworks = ({ runtime }: { runtime: Runtime }) => (
  <Sparks spray={FIREWORKS} runtime={runtime} />
);

const FOUNTAIN: Spray = {
  bursts: Array.from({ length: 8 }, (_, index) => ({
    x: PARK.x + 0.35,
    y: PLOT_HEIGHT + 0.55,
    z: PARK.z + 1,
    color: new Color(index % 2 ? "#ffffff" : "#a9e2fa"),
    delay: index / 8,
  })),
  sparks: 9,
  reach: 1.15,
  fall: 1.1,
  period: 1.72,
  size: 0.13,
};

export const Fountain = ({ runtime }: { runtime: Runtime }) => (
  <Sparks spray={FOUNTAIN} runtime={runtime} />
);
