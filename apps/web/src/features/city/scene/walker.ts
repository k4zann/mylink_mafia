import { debutSize } from "./debut";
import { cellAt, officeAt, PLOT_HEIGHT, type Point, type Pose } from "./layout";
import type { Placement } from "./placement";
import { findWalk, walkDuration, walkLength } from "./walk";

const ROAD_HEIGHT = 0.03;
const OFFICE_FLOOR = 0.07;

/** Turns the short way round. */
function turnTowards(from: number, to: number, share: number) {
  const difference = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + difference * share;
}

/** One person's position. It changes every frame, so React knows nothing about it. */
export class Walker {
  x: number;
  y: number;
  z: number;
  face: number;
  /** Units per second; 0 while standing. */
  speed = 0;
  /** The office around the person, who is out of sight while it is closed. */
  office: string | null;
  /** Fades people in and out, from 0 to 1. */
  presence = 0;
  /** Seconds since a newcomer came into view; null for everybody else. */
  debut: number | null = null;
  placement: Placement;

  private path: Point[] = [];
  private leg = 0;
  private onLeg = 0;

  constructor(placement: Placement) {
    this.placement = placement;
    this.x = placement.x;
    this.z = placement.z;
    this.face = placement.face;
    this.office = officeAt(placement);
    this.y = this.ground();
  }

  /** How large the person is drawn. */
  get size() {
    return this.presence * (this.debut === null ? 1 : debutSize(this.debut));
  }

  get pose(): Pose {
    return this.speed > 0 ? "stand" : this.placement.pose;
  }

  /** Does nothing when the person already goes there, so repeated data is harmless. */
  goTo(placement: Placement, instantly: boolean) {
    if (placement.key === this.placement.key) return;
    this.placement = placement;
    if (instantly) {
      this.arrive();
      return;
    }
    this.path = findWalk({ x: this.x, z: this.z }, placement);
    const length = walkLength(this.path);
    this.leg = 0;
    this.onLeg = 0;
    this.speed = length / Math.max(0.2, walkDuration(length));
  }

  arrive() {
    this.speed = 0;
    this.x = this.placement.x;
    this.z = this.placement.z;
    this.office = officeAt(this);
    this.y = this.ground();
  }

  update(delta: number) {
    if (this.speed > 0) this.walk(delta);
    else
      this.face = turnTowards(
        this.face,
        this.placement.face,
        1 - Math.exp(-delta * 7),
      );
    this.y += (this.ground() - this.y) * (1 - Math.exp(-delta * 16));
  }

  private walk(delta: number) {
    let left = this.speed * delta;
    while (this.leg < this.path.length - 1) {
      const from = this.path[this.leg];
      const to = this.path[this.leg + 1];
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      if (this.onLeg + left < length) {
        this.onLeg += left;
        const share = this.onLeg / length;
        this.x = from.x + (to.x - from.x) * share;
        this.z = from.z + (to.z - from.z) * share;
        this.face = turnTowards(
          this.face,
          Math.atan2(to.x - from.x, to.z - from.z),
          1 - Math.exp(-delta * 14),
        );
        this.office = officeAt(this);
        return;
      }
      left -= length - this.onLeg;
      this.onLeg = 0;
      this.leg++;
    }
    this.speed = 0;
    this.x = this.placement.x;
    this.z = this.placement.z;
    this.office = officeAt(this);
  }

  private ground() {
    if (!cellAt(this)) return ROAD_HEIGHT;
    const deep = this.speed > 0 ? 0 : (this.placement.deep ?? 0);
    return PLOT_HEIGHT + (this.office ? OFFICE_FLOOR : 0) - deep;
  }
}
