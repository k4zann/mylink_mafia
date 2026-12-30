import { BufferAttribute, BufferGeometry, Vector3 } from "three";

/** A point on a flat outline with the direction it faces: x, z, normal x, normal z. */
export type OutlinePoint = readonly [
  x: number,
  z: number,
  nx: number,
  nz: number,
];

/** A rectangle with round corners, seen from above. A large radius makes a circle. */
export function roundedRect(
  width: number,
  depth: number,
  radius: number,
  cornerSteps = 5,
): OutlinePoint[] {
  const r = Math.min(radius, width / 2, depth / 2);
  const cx = width / 2 - r;
  const cz = depth / 2 - r;
  const corners = [
    [cx, cz, 0],
    [-cx, cz, 1],
    [-cx, -cz, 2],
    [cx, -cz, 3],
  ] as const;
  return corners.flatMap(([x, z, quarter]) =>
    Array.from({ length: cornerSteps + 1 }, (_, step): OutlinePoint => {
      const angle = ((quarter + step / cornerSteps) * Math.PI) / 2;
      const nx = Math.cos(angle);
      const nz = Math.sin(angle);
      return [x + nx * r, z + nz * r, nx, nz];
    }),
  );
}

export const circle = (radius: number, steps = 32) =>
  roundedRect(radius * 2, radius * 2, radius, Math.ceil(steps / 4));

/** The same outline turned around the centre and moved outwards or inwards. */
export function transformOutline(
  outline: OutlinePoint[],
  { grow = 0, turn = 0 }: { grow?: number; turn?: number },
): OutlinePoint[] {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return outline.map(([x, z, nx, nz]) => {
    const px = x + nx * grow;
    const pz = z + nz * grow;
    return [
      px * cos - pz * sin,
      px * sin + pz * cos,
      nx * cos - nz * sin,
      nx * sin + nz * cos,
    ];
  });
}

/** Evenly spaced points along an outline, for windows, columns and fences. */
export function alongOutline(
  outline: OutlinePoint[],
  spacing: number,
): OutlinePoint[] {
  const lengths = outline.map(([x, z], index) => {
    const [nextX, nextZ] = outline[(index + 1) % outline.length];
    return Math.hypot(nextX - x, nextZ - z);
  });
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const count = Math.max(3, Math.round(total / spacing));
  const points: OutlinePoint[] = [];
  let edge = 0;
  let passed = 0;
  for (let index = 0; index < count; index++) {
    const distance = ((index + 0.5) * total) / count;
    while (passed + lengths[edge] < distance) passed += lengths[edge++];
    const share = (distance - passed) / lengths[edge];
    const from = outline[edge];
    const to = outline[(edge + 1) % outline.length];
    const nx = from[2] + (to[2] - from[2]) * share;
    const nz = from[3] + (to[3] - from[3]) * share;
    const length = Math.hypot(nx, nz) || 1;
    points.push([
      from[0] + (to[0] - from[0]) * share,
      from[1] + (to[1] - from[1]) * share,
      nx / length,
      nz / length,
    ]);
  }
  return points;
}

/** Like `alongOutline`, but keeps to the straight sides and leaves the corners empty. */
export function alongSides(
  outline: OutlinePoint[],
  spacing: number,
): OutlinePoint[] {
  return outline.flatMap(([x, z, nx, nz], index) => {
    const [toX, toZ] = outline[(index + 1) % outline.length];
    const count = Math.floor(Math.hypot(toX - x, toZ - z) / spacing);
    return Array.from({ length: count }, (_, step): OutlinePoint => {
      const share =
        0.5 +
        ((step - (count - 1) / 2) * spacing) / Math.hypot(toX - x, toZ - z);
      return [x + (toX - x) * share, z + (toZ - z) * share, nx, nz];
    });
  });
}

function indexedGeometry(
  positions: number[],
  normals: number[],
  indices: number[],
): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(positions), 3),
  );
  geometry.setAttribute(
    "normal",
    new BufferAttribute(new Float32Array(normals), 3),
  );
  geometry.setIndex(indices);
  return geometry;
}

/**
 * A plate standing on y = 0 with a soft upper edge. The underside is left out,
 * because the camera never sees it.
 */
export function slabGeometry(
  outline: OutlinePoint[],
  height: number,
  bevel: number,
  bevelSteps = 2,
): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const count = outline.length;

  const rings: { inset: number; y: number; tilt: number }[] = [
    { inset: 0, y: 0, tilt: 0 },
  ];
  if (bevel > 0) {
    for (let step = 0; step <= bevelSteps; step++) {
      const tilt = (step / bevelSteps) * (Math.PI / 2);
      rings.push({
        inset: bevel * (1 - Math.cos(tilt)),
        y: height - bevel + bevel * Math.sin(tilt),
        tilt,
      });
    }
  } else {
    rings.push({ inset: 0, y: height, tilt: 0 });
  }
  for (const { inset, y, tilt } of rings) {
    for (const [x, z, nx, nz] of outline) {
      positions.push(x - nx * inset, y, z - nz * inset);
      normals.push(nx * Math.cos(tilt), Math.sin(tilt), nz * Math.cos(tilt));
    }
  }
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let index = 0; index < count; index++) {
      const a = ring * count + index;
      const b = ring * count + ((index + 1) % count);
      indices.push(a, a + count, b, b, a + count, b + count);
    }
  }
  const top = positions.length / 3;
  for (const [x, z, nx, nz] of outline) {
    positions.push(x - nx * bevel, height, z - nz * bevel);
    normals.push(0, 1, 0);
  }
  for (let index = 1; index < count - 1; index++)
    indices.push(top, top + index + 1, top + index);

  return indexedGeometry(positions, normals, indices);
}

/** A flat band on the ground between two sizes of the same outline. */
export function bandGeometry(
  outline: OutlinePoint[],
  width: number,
): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  outline.forEach(([x, z, nx, nz], index) => {
    positions.push(x, 0, z, x - nx * width, 0, z - nz * width);
    normals.push(0, 1, 0, 0, 1, 0);
    const a = index * 2;
    const b = ((index + 1) % outline.length) * 2;
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  });
  return indexedGeometry(positions, normals, indices);
}

/**
 * Pulls a cross-section (points as [across, up], drawn anticlockwise when seen
 * along the path) along a path of points, for roads and rails.
 */
export function sweepGeometry(
  path: Vector3[],
  section: [across: number, up: number][],
  closed: boolean,
): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const tangent = new Vector3();
  const side = new Vector3();
  const up = new Vector3(0, 1, 0);
  const stride = section.length * 2;

  path.forEach((point, index) => {
    const last = path.length - 1;
    const before = path[closed ? (index + last) % path.length : index - 1];
    const after = path[closed ? (index + 1) % path.length : index + 1];
    tangent.subVectors(after ?? point, before ?? point).setY(0);
    side.crossVectors(tangent, up).normalize();
    section.forEach(([across, height], corner) => {
      const [nextAcross, nextHeight] = section[(corner + 1) % section.length];
      const length = Math.hypot(nextAcross - across, nextHeight - height);
      const normalAcross = (nextHeight - height) / length;
      const normalUp = -(nextAcross - across) / length;
      for (const [a, h] of [
        [across, height],
        [nextAcross, nextHeight],
      ]) {
        positions.push(point.x + side.x * a, point.y + h, point.z + side.z * a);
        normals.push(side.x * normalAcross, normalUp, side.z * normalAcross);
      }
    });
  });

  const spans = closed ? path.length : path.length - 1;
  for (let span = 0; span < spans; span++) {
    const here = span * stride;
    const next = ((span + 1) % path.length) * stride;
    for (let corner = 0; corner < section.length; corner++) {
      const a = here + corner * 2;
      const b = next + corner * 2;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return indexedGeometry(positions, normals, indices);
}
