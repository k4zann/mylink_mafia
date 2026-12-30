import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  type Float32BufferAttribute,
  LatheGeometry,
  Matrix3,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  circle,
  type OutlinePoint,
  roundedRect,
  slabGeometry,
} from "./geometry";

export type Triple = readonly [x: number, y: number, z: number];

type Style = {
  /** The colour it shines with at night. */
  glow?: string;
  /** Radians around x, y and z. */
  turn?: Triple;
  scale?: Triple;
};

type Part = Style & {
  geometry: BufferGeometry;
  matrix: Matrix4;
  color: string;
  bone: number;
};

const primitives = new Map<string, BufferGeometry>();

function cached(key: string, create: () => BufferGeometry): BufferGeometry {
  let geometry = primitives.get(key);
  if (!geometry) {
    geometry = create();
    primitives.set(key, geometry);
  }
  return geometry;
}

const ONE: Triple = [1, 1, 1];
const NO_TURN: Triple = [0, 0, 0];

/**
 * Collects simple coloured shapes and joins them into one geometry, so that a
 * whole building is a single draw call. `clayMaterial` draws the result.
 */
export class Shapes {
  private readonly parts: Part[] = [];
  private frame = new Matrix4();
  private bone = 0;

  /**
   * Everything drawn inside `draw` is moved and turned together, around y or
   * around x, y and z.
   */
  at([x, y, z]: Triple, turn: number | Triple, draw: () => void): this {
    const outer = this.frame;
    const euler =
      typeof turn === "number"
        ? new Euler(0, turn, 0)
        : new Euler(...turn, "YXZ");
    this.frame = outer
      .clone()
      .multiply(
        new Matrix4().makeRotationFromEuler(euler).setPosition(x, y, z),
      );
    draw();
    this.frame = outer;
    return this;
  }

  /** Everything drawn inside `draw` follows this bone of a character. */
  onBone(bone: number, draw: () => void): this {
    const outer = this.bone;
    this.bone = bone;
    draw();
    this.bone = outer;
    return this;
  }

  add(
    geometry: BufferGeometry,
    at: Triple,
    color: string,
    { glow, turn = NO_TURN, scale = ONE }: Style = {},
  ): this {
    const matrix = new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(...turn)),
      new Vector3(...scale),
    );
    this.parts.push({
      geometry,
      matrix: matrix.premultiply(this.frame),
      color,
      glow,
      bone: this.bone,
    });
    return this;
  }

  /** A plate with round corners standing on `at`. */
  slab(
    [width, height, depth]: Triple,
    at: Triple,
    color: string,
    {
      radius = 0.08,
      bevel = 0.05,
      steps = 3,
      ...style
    }: Style & { radius?: number; bevel?: number; steps?: number } = {},
  ): this {
    const geometry = cached(
      `slab ${width} ${height} ${depth} ${radius} ${bevel} ${steps}`,
      () =>
        slabGeometry(roundedRect(width, depth, radius, steps), height, bevel),
    );
    return this.add(geometry, at, color, style);
  }

  /** A plate with any convex outline standing on `at`. */
  plate(
    outline: OutlinePoint[],
    height: number,
    at: Triple,
    color: string,
    { bevel = 0.08, ...style }: Style & { bevel?: number } = {},
  ): this {
    return this.add(slabGeometry(outline, height, bevel), at, color, style);
  }

  /** A box around its centre, with every edge rounded. */
  pillow(
    [width, height, depth]: Triple,
    at: Triple,
    color: string,
    {
      radius = 0.08,
      steps = 2,
      ...style
    }: Style & { radius?: number; steps?: number } = {},
  ): this {
    const geometry = cached(
      `pillow ${width} ${height} ${depth} ${radius} ${steps}`,
      () => new RoundedBoxGeometry(width, height, depth, steps, radius),
    );
    return this.add(geometry, at, color, style);
  }

  /** A plain box around its centre, for thin details. */
  box(size: Triple, at: Triple, color: string, style?: Style): this {
    const geometry = cached("box", () => new BoxGeometry(1, 1, 1));
    return this.add(geometry, at, color, { ...style, scale: size });
  }

  /** A cylinder standing on `at`. */
  cylinder(
    radius: number,
    height: number,
    at: Triple,
    color: string,
    {
      bevel = 0.04,
      steps = 20,
      ...style
    }: Style & { bevel?: number; steps?: number } = {},
  ): this {
    const geometry = cached(
      `cylinder ${radius} ${height} ${bevel} ${steps}`,
      () => slabGeometry(circle(radius, steps), height, bevel),
    );
    return this.add(geometry, at, color, style);
  }

  /** A round body made by turning a profile of [radius, height] points. */
  lathe(
    profile: [radius: number, height: number][],
    at: Triple,
    color: string,
    { steps = 20, ...style }: Style & { steps?: number } = {},
  ): this {
    const geometry = cached(
      `lathe ${profile.join(" ")} ${steps}`,
      () =>
        new LatheGeometry(
          profile.map(([radius, height]) => new Vector2(radius, height)),
          steps,
        ),
    );
    return this.add(geometry, at, color, style);
  }

  /** A cone with a soft tip standing on `at`. */
  cone(
    radius: number,
    height: number,
    at: Triple,
    color: string,
    style?: Style & { steps?: number },
  ): this {
    return this.lathe(
      [
        [0, 0],
        [radius * 0.86, 0],
        [radius * 0.98, height * 0.035],
        [radius, height * 0.09],
        [radius * 0.93, height * 0.17],
        [radius * 0.16, height * 0.93],
        [radius * 0.09, height * 0.985],
        [0, height],
      ],
      at,
      color,
      style,
    );
  }

  sphere(
    radius: number,
    at: Triple,
    color: string,
    { steps = 16, ...style }: Style & { steps?: number } = {},
  ): this {
    const geometry = cached(
      `sphere ${radius} ${steps}`,
      () => new SphereGeometry(radius, steps, Math.ceil(steps * 0.7)),
    );
    return this.add(geometry, at, color, style);
  }

  /** A ring around its centre, facing the viewer along z until it is turned. */
  ring(
    radius: number,
    thickness: number,
    at: Triple,
    color: string,
    {
      steps = 36,
      arc = Math.PI * 2,
      ...style
    }: Style & { steps?: number; arc?: number } = {},
  ): this {
    const geometry = cached(
      `ring ${radius} ${thickness} ${steps} ${arc}`,
      () => new TorusGeometry(radius, thickness, 10, steps, arc),
    );
    return this.add(geometry, at, color, style);
  }

  tube(
    curve: ConstructorParameters<typeof TubeGeometry>[0],
    thickness: number,
    color: string,
    { steps = 24, ...style }: Style & { steps?: number } = {},
  ): this {
    return this.add(
      new TubeGeometry(curve, steps, thickness, 6),
      NO_TURN,
      color,
      style,
    );
  }

  /** With `skinned`, the geometry also says which bone moves each point. */
  build({ skinned = false }: { skinned?: boolean } = {}): BufferGeometry {
    let vertexCount = 0;
    let indexCount = 0;
    for (const { geometry } of this.parts) {
      const count = geometry.getAttribute("position").count;
      vertexCount += count;
      indexCount += geometry.index?.count ?? count;
    }
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);
    const glows = new Float32Array(vertexCount * 3);
    const skinIndices = skinned ? new Uint16Array(vertexCount * 4) : null;
    const skinWeights = skinned ? new Float32Array(vertexCount * 4) : null;
    const indices = new Uint32Array(indexCount);

    const vector = new Vector3();
    const normalMatrix = new Matrix3();
    const color = new Color();
    const glow = new Color();
    let vertex = 0;
    let index = 0;
    for (const part of this.parts) {
      const position = part.geometry.getAttribute(
        "position",
      ) as Float32BufferAttribute;
      const normal = part.geometry.getAttribute(
        "normal",
      ) as Float32BufferAttribute;
      normalMatrix.getNormalMatrix(part.matrix);
      color.set(part.color);
      glow.set(part.glow ?? "#000000");
      for (let i = 0; i < position.count; i++) {
        const target = vertex + i;
        vector
          .fromBufferAttribute(position, i)
          .applyMatrix4(part.matrix)
          .toArray(positions, target * 3);
        vector
          .fromBufferAttribute(normal, i)
          .applyMatrix3(normalMatrix)
          .normalize()
          .toArray(normals, target * 3);
        color.toArray(colors, target * 3);
        glow.toArray(glows, target * 3);
        if (skinIndices && skinWeights) {
          skinIndices[target * 4] = part.bone;
          skinWeights[target * 4] = 1;
        }
      }
      const source = part.geometry.index;
      const count = source?.count ?? position.count;
      for (let i = 0; i < count; i++)
        indices[index + i] = vertex + (source ? source.getX(i) : i);
      vertex += position.count;
      index += count;
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new BufferAttribute(normals, 3));
    geometry.setAttribute("color", new BufferAttribute(colors, 3));
    geometry.setAttribute("glow", new BufferAttribute(glows, 3));
    if (skinIndices && skinWeights) {
      geometry.setAttribute("skinIndex", new BufferAttribute(skinIndices, 4));
      geometry.setAttribute("skinWeight", new BufferAttribute(skinWeights, 4));
    }
    geometry.setIndex(new BufferAttribute(indices, 1));
    return geometry;
  }
}
