import {
  AISLE,
  CELL,
  type Cell,
  cellAt,
  cellCenter,
  cellIndex,
  GRID,
  OFFICE,
  officeAt,
  PLACE_CELLS,
  PLOT,
  type Point,
  TEAM_CELLS,
  wayToAisle,
} from "./layout";

/**
 * People walk along the kerb around every block, cross at the zebras and enter a
 * block only at its gates. That keeps them out of buildings and off the lanes.
 */

const KERB = PLOT + 0.18;
const CORNER = 4.2;

/** The kerb around one block, clockwise on the screen from its right side. */
const KERB_POINTS = [
  [KERB, CORNER],
  [CORNER, KERB],
  [-CORNER, KERB],
  [-KERB, CORNER],
  [-KERB, -CORNER],
  [-CORNER, -KERB],
  [CORNER, -KERB],
  [KERB, -CORNER],
] as const;

type Gate = {
  at: readonly [x: number, z: number];
  between: readonly [from: number, to: number];
};

const RIGHT = (z: number): Gate => ({ at: [KERB, z], between: [7, 0] });
const LEFT = (z: number): Gate => ({ at: [-KERB, z], between: [3, 4] });
const FRONT = (x: number): Gate => ({ at: [x, KERB], between: [1, 2] });
const BACK = (x: number): Gate => ({ at: [x, -KERB], between: [5, 6] });

const OPEN_BLOCK = [RIGHT(0), LEFT(0), FRONT(0), BACK(0)];
const gatesByCell = new Map<number, Gate[]>([
  ...Object.values(TEAM_CELLS).map((cell): [number, Gate[]] => [
    cellIndex(cell),
    [RIGHT(AISLE)],
  ]),
  // The café itself stands at the back of its block.
  ...PLACE_CELLS.cafe.map((cell): [number, Gate[]] => [
    cellIndex(cell),
    [FRONT(0), RIGHT(3), LEFT(3)],
  ]),
]);

type Node = Point & { links: { to: number; length: number }[] };

function buildGraph() {
  const nodes: Node[] = [];
  const gates = new Map<number, number[]>();
  const kerb = (column: number, row: number, corner: number) =>
    starts[cellIndex([column, row])] + corner;
  const link = (a: number, b: number) => {
    const length = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z);
    nodes[a].links.push({ to: b, length });
    nodes[b].links.push({ to: a, length });
  };

  const starts: number[] = [];
  const cells: Cell[] = [];
  for (let row = 0; row < GRID; row++)
    for (let column = 0; column < GRID; column++) cells.push([column, row]);

  for (const cell of cells) {
    const center = cellCenter(cell);
    const start = nodes.length;
    starts.push(start);
    for (const [x, z] of KERB_POINTS)
      nodes.push({ x: center.x + x, z: center.z + z, links: [] });
    KERB_POINTS.forEach((_, index) => {
      link(start + index, start + ((index + 1) % KERB_POINTS.length));
    });
    gates.set(
      cellIndex(cell),
      (gatesByCell.get(cellIndex(cell)) ?? OPEN_BLOCK).map(
        ({ at: [x, z], between: [from, to] }) => {
          const gate = nodes.length;
          nodes.push({ x: center.x + x, z: center.z + z, links: [] });
          link(gate, start + from);
          link(gate, start + to);
          return gate;
        },
      ),
    );
  }
  for (const [column, row] of cells) {
    if (column + 1 < GRID) {
      link(kerb(column, row, 0), kerb(column + 1, row, 3));
      link(kerb(column, row, 7), kerb(column + 1, row, 4));
    }
    if (row + 1 < GRID) {
      link(kerb(column, row, 1), kerb(column, row + 1, 6));
      link(kerb(column, row, 2), kerb(column, row + 1, 5));
    }
  }
  return { nodes, gates };
}

const graph = buildGraph();

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

/** Inside an office people step into the aisle first and then go to the door. */
function wayOut(from: Point): Point[] {
  const cell = officeAt(from) && cellAt(from);
  if (!cell) return [];
  const center = cellCenter(cell);
  return wayToAisle({ x: from.x - center.x, z: from.z - center.z }).map(
    ({ x, z }) => ({ x: x + center.x, z: z + center.z }),
  );
}

const doorstep = (cell: Cell): Point => {
  const center = cellCenter(cell);
  return { x: center.x + OFFICE + 0.4, z: center.z + AISLE };
};

/** The graph's points that can be reached directly, with the distance to each. */
function entries(from: Point): Map<number, number> {
  const cell = cellAt(from);
  if (cell) {
    const exit = wayOut(from).at(-1) ?? from;
    return new Map(
      (graph.gates.get(cellIndex(cell)) ?? []).map((gate) => [
        gate,
        distance(exit, graph.nodes[gate]),
      ]),
    );
  }
  let nearest = 0;
  graph.nodes.forEach((node, index) => {
    if (distance(from, node) < distance(from, graph.nodes[nearest]))
      nearest = index;
  });
  return new Map([[nearest, distance(from, graph.nodes[nearest])]]);
}

/** The shortest way between two points, including both of them. */
export function findWalk(from: Point, to: Point): Point[] {
  const fromCell = cellAt(from);
  const toCell = cellAt(to);
  if (fromCell && toCell && cellIndex(fromCell) === cellIndex(toCell))
    return [
      from,
      ...wayOut(from),
      // Between a room and its garden there is only the door.
      ...(officeAt(from) === officeAt(to) ? [] : [doorstep(fromCell)]),
      ...wayOut(to).reverse(),
      to,
    ];

  const { nodes } = graph;
  const reached = nodes.map(() => Number.POSITIVE_INFINITY);
  const previous = nodes.map(() => -1);
  const open = new Set<number>();
  for (const [node, length] of entries(from)) {
    reached[node] = length;
    open.add(node);
  }
  const exits = entries(to);
  while (open.size > 0) {
    let nearest = -1;
    for (const node of open)
      if (nearest < 0 || reached[node] < reached[nearest]) nearest = node;
    open.delete(nearest);
    for (const { to: next, length } of nodes[nearest].links) {
      if (reached[nearest] + length >= reached[next]) continue;
      reached[next] = reached[nearest] + length;
      previous[next] = nearest;
      open.add(next);
    }
  }

  let last = -1;
  let best = Number.POSITIVE_INFINITY;
  for (const [node, length] of exits) {
    if (reached[node] + length >= best) continue;
    best = reached[node] + length;
    last = node;
  }
  const path: Point[] = [];
  for (let node = last; node >= 0; node = previous[node])
    path.unshift({ x: nodes[node].x, z: nodes[node].z });
  return [from, ...wayOut(from), ...path, ...wayOut(to).reverse(), to];
}

export const walkLength = (path: Point[]) =>
  path.reduce(
    (sum, point, index) =>
      index === 0 ? 0 : sum + distance(path[index - 1], point),
    0,
  );

const WALKING_SPEED = 3.4;
const LONGEST_WALK = 6;

/** Seconds. Nobody watches a longer walk, so people hurry when it is far. */
export const walkDuration = (length: number) =>
  Math.min(LONGEST_WALK, length / WALKING_SPEED);

/** The middle lines of the roads, for lane marks and traffic. */
export const ROADS = Array.from(
  { length: GRID + 1 },
  (_, index) => (index - GRID / 2) * CELL,
);
