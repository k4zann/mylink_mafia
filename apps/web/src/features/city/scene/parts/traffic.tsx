import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, type InstancedMesh, Vector3 } from "three";
import { CELL } from "../layout";
import { alongOutline, roundedRect } from "../model/geometry";
import { clayMaterial } from "../model/material";
import { CAR_COLORS, drawBus, drawCar } from "../model/places";
import { Shapes, type Triple } from "../model/shapes";
import { highwayCurve, ROAD_TOP } from "../model/terrain";
import { SoftShadows } from "./soft-shadows";
import { useDisposed } from "./use-disposed";
import { placeInstance } from "./use-instances";

/** Evenly spaced points of a closed road, so that a number is a place on it. */
type Route = Vector3[];

const LANE = 0.86;

/** Cars keep to the right: clockwise on the inner lane and back on the outer one. */
function cityRoute(half: number, clockwise: boolean): Route {
  const edge = half + (clockwise ? -LANE : LANE);
  const outline = roundedRect(edge * 2, edge * 2, clockwise ? 2 : 3.4, 8);
  const route = alongOutline(outline, 0.5).map(
    ([x, z]) => new Vector3(x, ROAD_TOP, z),
  );
  return clockwise ? route : route.reverse();
}

function highwayRoute(forwards: boolean): Route {
  const points = highwayCurve.getSpacedPoints(520).slice(0, -1);
  const up = new Vector3(0, 1, 0);
  const route = points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    const side = new Vector3()
      .subVectors(next, point)
      .setY(0)
      .cross(up)
      .normalize();
    return point.clone().addScaledVector(side, forwards ? LANE : -LANE);
  });
  return forwards ? route : route.reverse();
}

type Vehicle = { route: Route; start: number; speed: number; color: Color };

function createTraffic() {
  const outer = cityRoute(CELL * 2, true);
  const outerBack = cityRoute(CELL * 2, false);
  const inner = cityRoute(CELL, true);
  const innerBack = cityRoute(CELL, false);
  const raised = highwayRoute(true);
  const raisedBack = highwayRoute(false);
  let painted = 0;
  const drive = (route: Route, speed: number, starts: number[]): Vehicle[] =>
    starts.map((start) => ({
      route,
      speed,
      start: start * route.length,
      color: new Color(CAR_COLORS[painted++ % CAR_COLORS.length]),
    }));
  return {
    // One speed on each lane, so nobody drives into the car in front.
    cars: [
      ...drive(outer, 3.4, [0.05, 0.4, 0.72]),
      ...drive(outerBack, 3.4, [0.2, 0.62]),
      ...drive(inner, 2.8, [0.1, 0.62]),
      ...drive(innerBack, 2.8, [0.38]),
      ...drive(raised, 6.5, [0.02, 0.24, 0.41, 0.66]),
      ...drive(raisedBack, 6.5, [0.12, 0.35, 0.8]),
    ],
    buses: [
      ...drive(outerBack, 3.4, [0.9]),
      ...drive(raised, 6.5, [0.86]),
      ...drive(raisedBack, 6.5, [0.55]),
    ],
  };
}

const BUS = new Color("#f4664a");
const CAR_SHADOW: Triple = [1.75, 1, 2.7];
const BUS_SHADOW: Triple = [2.1, 1, 4.4];

export function Traffic({ still }: { still: boolean }) {
  const { cars, buses } = useMemo(createTraffic, []);
  const car = useMemo(() => {
    const shapes = new Shapes();
    drawCar(shapes, "#ffffff");
    return shapes.build();
  }, []);
  const bus = useMemo(() => {
    const shapes = new Shapes();
    drawBus(shapes, "#ffffff");
    return shapes.build();
  }, []);
  useDisposed(car);
  useDisposed(bus);

  return (
    <>
      <Vehicles
        vehicles={cars}
        geometry={car}
        still={still}
        shadow={CAR_SHADOW}
      />
      <Vehicles
        vehicles={buses}
        geometry={bus}
        still={still}
        shadow={BUS_SHADOW}
        color={BUS}
      />
    </>
  );
}

function Vehicles({
  vehicles,
  geometry,
  still,
  shadow,
  color,
}: {
  shadow: Triple;
  vehicles: Vehicle[];
  geometry: ReturnType<Shapes["build"]>;
  still: boolean;
  color?: Color;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const shadows = useRef<InstancedMesh>(null);
  const driven = useRef(0);
  const at = useMemo<[number, number, number]>(() => [0, 0, 0], []);

  useLayoutEffect(() => {
    vehicles.forEach((vehicle, index) => {
      mesh.current?.setColorAt(index, color ?? vehicle.color);
    });
  }, [vehicles, color]);

  useFrame((_, delta) => {
    if (!mesh.current || !shadows.current) return;
    if (!still) driven.current += Math.min(delta, 0.1);
    for (let index = 0; index < vehicles.length; index++) {
      const { route, start, speed } = vehicles[index];
      const spacing = route[0].distanceTo(route[1]);
      const place = (start + (driven.current * speed) / spacing) % route.length;
      const step = Math.floor(place);
      const share = place - step;
      const from = route[step];
      const to = route[(step + 1) % route.length];
      const ahead = route[(step + 3) % route.length];
      at[0] = from.x + (to.x - from.x) * share;
      at[1] = from.y + (to.y - from.y) * share;
      at[2] = from.z + (to.z - from.z) * share;
      const turn = Math.atan2(ahead.x - at[0], ahead.z - at[2]);
      placeInstance(mesh.current, index, at, turn);
      at[0] -= 0.14;
      at[1] += 0.03;
      placeInstance(shadows.current, index, at, turn, shadow);
    }
    shadows.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[geometry, clayMaterial, vehicles.length]}
        frustumCulled={false}
        receiveShadow
      />
      <SoftShadows ref={shadows} count={vehicles.length} />
    </>
  );
}
