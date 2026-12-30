import {
  Bone,
  type BufferGeometry,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Vector3,
} from "three";
import type { Pose } from "./layout";
import { BONES, JOINTS } from "./model/character";
import { clayMaterial } from "./model/material";

/** Angles in radians. Raising an arm or a leg forwards is negative. */
type Joints = {
  leftArm: number;
  rightArm: number;
  /** How far the arms are away from the body. */
  spread: number;
  leftLeg: number;
  rightLeg: number;
  nod: number;
  look: number;
  lean: number;
  lift: number;
  /** There are no knees, so legs get shorter when a person sits. */
  fold: number;
};

const REST: Joints = {
  leftArm: 0,
  rightArm: 0,
  spread: 0.08,
  leftLeg: 0,
  rightLeg: 0,
  nod: 0,
  look: 0,
  lean: 0,
  lift: 0,
  fold: 0,
};
const JOINT_NAMES = Object.keys(REST) as (keyof Joints)[];

/** The size of a step; faster people also take quicker steps, but not absurdly quick. */
const STEP = 3.1;
const QUICKEST = 13;

/** A character's mesh with its bones, shared by the city and the stage. */
export class CharacterRig {
  readonly mesh: SkinnedMesh;
  private readonly bones: Record<keyof typeof BONES, Bone>;
  private readonly target: Joints = { ...REST };
  private readonly current: Joints = { ...REST };
  private stride = 0;

  /** `seed` keeps people from moving in step with each other. */
  constructor(
    geometry: BufferGeometry,
    private readonly seed: number,
  ) {
    const names = Object.keys(BONES) as (keyof typeof BONES)[];
    this.bones = Object.fromEntries(
      names.map((name) => [name, new Bone()]),
    ) as Record<keyof typeof BONES, Bone>;
    const { body } = this.bones;
    for (const name of names) {
      const [x, y, z] = JOINTS[name];
      const joint = this.bones[name];
      if (name === "body") {
        joint.position.set(x, y, z);
        continue;
      }
      joint.position.set(x - JOINTS.body[0], y - JOINTS.body[1], z);
      body.add(joint);
    }
    this.mesh = new SkinnedMesh(geometry, clayMaterial);
    this.mesh.add(body);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new Skeleton(names.map((name) => this.bones[name])));
    // Without it three.js measures every bone of every person to find one.
    this.mesh.boundingSphere = new Sphere(new Vector3(0, 0.9, 0), 1.5);
  }

  animate(pose: Pose, speed: number, time: number, delta: number) {
    const goal = Object.assign(this.target, REST);
    const beat = time + this.seed * 1.7;
    if (speed > 0) {
      this.stride += Math.min(QUICKEST, speed * STEP) * delta;
      const swing = Math.sin(this.stride);
      goal.leftLeg = swing * 0.72;
      goal.rightLeg = -swing * 0.72;
      goal.leftArm = -swing * 0.62;
      goal.rightArm = swing * 0.62;
      goal.lift = Math.abs(Math.cos(this.stride)) * 0.05;
      goal.lean = 0.07;
    } else {
      this.pose(goal, pose, beat);
    }
    const share = 1 - Math.exp(-delta * (speed > 0 ? 26 : 11));
    for (const name of JOINT_NAMES)
      this.current[name] += (goal[name] - this.current[name]) * share;
    this.apply();
  }

  private pose(goal: Joints, pose: Pose, beat: number) {
    const breath = Math.sin(beat * 1.9);
    goal.look = Math.sin(beat * 0.43) * 0.32 + Math.sin(beat * 0.91) * 0.12;
    goal.nod = breath * 0.02;
    goal.spread = 0.1 + breath * 0.02;
    switch (pose) {
      case "stand":
        goal.leftArm = Math.sin(beat * 1.1) * 0.07;
        goal.rightArm = -Math.sin(beat * 1.1 + 0.6) * 0.07;
        break;
      case "type":
        goal.leftLeg = goal.rightLeg = -1.5;
        goal.fold = 0.45;
        goal.leftArm = -1.05 + Math.sin(beat * 15) * 0.07;
        goal.rightArm = -1.05 + Math.sin(beat * 13 + 1) * 0.07;
        goal.spread = -0.12;
        goal.look *= 0.35;
        goal.nod = 0.13;
        break;
      case "sit":
      case "talk": {
        goal.leftLeg = goal.rightLeg = -1.5;
        goal.fold = 0.45;
        // Now and then somebody explains something with their hands.
        const active = Math.max(0, Math.sin(beat * 0.6)) ** 2;
        goal.leftArm = -0.72 - active * (0.35 + Math.sin(beat * 5) * 0.28);
        goal.rightArm = -0.72 - active * 0.2;
        goal.nod = Math.sin(beat * 2.6) * 0.06 * active;
        break;
      }
      case "cheer": {
        const wave = Math.sin(beat * 6.5);
        goal.leftArm = -2.75 + wave * 0.22;
        goal.rightArm = -2.75 - wave * 0.22;
        goal.spread = 0.3;
        goal.lift = Math.max(0, Math.sin(beat * 6.5)) * 0.16;
        goal.nod = -0.12;
        break;
      }
    }
  }

  private apply() {
    const { body, head, leftArm, rightArm, leftLeg, rightLeg } = this.bones;
    const now = this.current;
    body.position.y = JOINTS.body[1] + now.lift;
    body.rotation.x = now.lean;
    head.rotation.set(now.nod, now.look, 0);
    leftArm.rotation.set(now.leftArm, 0, now.spread);
    rightArm.rotation.set(now.rightArm, 0, -now.spread);
    leftLeg.rotation.x = now.leftLeg;
    rightLeg.rotation.x = now.rightLeg;
    leftLeg.scale.y = rightLeg.scale.y = 1 - now.fold;
  }

  dispose() {
    this.mesh.skeleton.dispose();
  }
}
