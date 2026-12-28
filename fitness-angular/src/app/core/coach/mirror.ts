import {
  ANKLE,
  Arm,
  FOREARM,
  Frame,
  Joints,
  Leg,
  SHIN,
  THIGH,
  UPPER_ARM,
  add,
  cross,
  hipAt,
  reject,
  scale,
  shoulderAt,
  sub,
  unit,
} from '../body/figure';
import { V3 } from '../body/moves';
import { Landmark } from './coach-exercises';

/** Share of each new frame that is used; the rest smooths out camera noise. */
const FOLLOW = 0.45;
const VISIBLE = 0.45;

/** Landmarks of the person's right side, which a mirror shows on the right. */
const RIGHT = { shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 };
/** Every left landmark is numbered one lower. */
const LEFT_OFFSET = -1;

const middle = (a: V3, b: V3): V3 => scale(add(a, b), 0.5);

function frame(right: V3, up: V3): Frame {
  const u = unit(up);
  const r = unit(reject(right, u));
  return { r, u, f: cross(r, u) };
}

/**
 * Turns tracked landmarks into the figure's skeleton. Only directions are taken
 * from the person: the figure keeps its own proportions, so everyone fits it.
 */
export class BodyMirror {
  private points: V3[] | null = null;

  update(landmarks: Landmark[]): Joints | null {
    const seen = (index: number): boolean => (landmarks[index]?.visibility ?? 0) > VISIBLE;
    if (landmarks.length < 33 || ![11, 12].every(seen)) return null;

    // Flipping every axis gives y up, z towards the viewer, and a mirror image.
    const fresh = landmarks.map(({ x, y, z }): V3 => [-x, -y, -z]);
    const last = this.points;
    const p = last ? fresh.map((point, i) => add(scale(last[i], 1 - FOLLOW), scale(point, FOLLOW))) : fresh;
    this.points = p;

    const up = sub(middle(p[11], p[12]), middle(p[23], p[24]));
    const hips = frame(sub(p[24], p[23]), up);
    const chest = frame(sub(p[12], p[11]), up);
    const pelvis: V3 = [0, 0, 0];
    const body = { pelvis, hips, chest };

    const ears = middle(p[7], p[8]);
    const face = unit(sub(p[0], ears));
    const headRight = unit(sub(p[8], p[7]));
    // The nose sits a little below the ears, so level it before using it.
    const headUp = unit(sub(cross(face, headRight), scale(face, 0.25)));
    const head = frame(headRight, headUp);

    const legsSeen = seen(25) || seen(26);
    const leg = (index: 0 | 1): Leg => {
      const at = (name: keyof typeof RIGHT): V3 => p[RIGHT[name] + index * LEFT_OFFSET];
      const hip = hipAt(pelvis, hips, index ? -1 : 1);
      // Out of view, usually behind a desk: let the legs stand.
      const down: V3 = [0, -1, 0];
      const thigh = legsSeen ? unit(sub(at('knee'), at('hip'))) : down;
      const shin = legsSeen ? unit(sub(at('ankle'), at('knee'))) : down;
      const knee = add(hip, scale(thigh, THIGH));
      return {
        hip,
        knee,
        ankle: add(knee, scale(shin, SHIN)),
        foot: legsSeen ? unit(sub(at('toe'), at('heel'))) : unit([hips.f[0], 0, hips.f[2]]),
      };
    };
    const arm = (index: 0 | 1): Arm => {
      const at = (name: keyof typeof RIGHT): V3 => p[RIGHT[name] + index * LEFT_OFFSET];
      const shoulder = shoulderAt(body, index ? -1 : 1);
      const elbow = add(shoulder, scale(unit(sub(at('elbow'), at('shoulder'))), UPPER_ARM));
      return { shoulder, elbow, wrist: add(elbow, scale(unit(sub(at('wrist'), at('elbow'))), FOREARM)) };
    };

    return grounded({ ...body, head, legs: [leg(0), leg(1)], arms: [arm(0), arm(1)], neutral: 0 });
  }
}

/** Rests the lowest point on the floor: a foot, or a hand in a push-up. */
function grounded(joints: Joints): Joints {
  const lowest = Math.min(
    ...joints.legs.flatMap(leg => [leg.ankle[1] - ANKLE, leg.knee[1] - ANKLE]),
    ...joints.arms.map(arm => arm.wrist[1] - ANKLE),
    joints.pelvis[1] - 0.12
  );
  const up = (point: V3): V3 => [point[0], point[1] - lowest, point[2]];
  const [a, b] = joints.legs;
  const [c, d] = joints.arms;
  const leg = (l: Leg): Leg => ({ hip: up(l.hip), knee: up(l.knee), ankle: up(l.ankle), foot: l.foot });
  const arm = (l: Arm): Arm => ({ shoulder: up(l.shoulder), elbow: up(l.elbow), wrist: up(l.wrist) });
  return { ...joints, pelvis: up(joints.pelvis), legs: [leg(a), leg(b)], arms: [arm(c), arm(d)] };
}
