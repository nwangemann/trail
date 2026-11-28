import { TorusGeometry } from 'three';
import { ball, cyl, merge, part, prism, ring, type V3 } from './build.ts';

// The cactus guide, in metres, facing +Z: a saguaro with two arms, a face and a neckerchief.

const R = 0.3;
const ARM_R = 0.17;
const SIDEWAYS: V3 = [0, 0, Math.PI / 2];

/** An arm in the shape of an L: out from the trunk by `out`, then up by `up`. `side` is ±1. */
function arm(side: number, out: number, up: number, at: V3) {
  const [x, y, z] = at;
  const elbow = x + side * out;
  return [
    cyl(ARM_R, ARM_R, out, [x + (side * out) / 2, y, z], 'cactus', SIDEWAYS, 8),
    ball(ARM_R, [elbow, y, z], 'cactus'),
    cyl(ARM_R * 0.94, ARM_R, up, [elbow, y + up / 2, z], 'cactus', undefined, 8),
    ball(ARM_R * 0.94, [elbow, y + up, z], 'cactus'),
  ];
}

const FACE_Y = 1.65;
const SMILE = new TorusGeometry(0.07, 0.014, 4, 8, Math.PI);

export const CACTUS_BODY = merge([
  cyl(R * 0.94, R, 1.9, [0, 0.95, 0], 'cactus', undefined, 10),
  ball(R * 0.94, [0, 1.9, 0], 'cactus'),
  // Its left arm (+X), lower and longer.
  ...arm(1, 0.45 + R * 0.7, 0.7, [R * 0.3, 1.0, 0]),
  // The face: two eyes and a small smile.
  ball(0.06, [-0.11, FACE_Y, R * 0.93], 'panel', undefined, 0),
  ball(0.06, [0.11, FACE_Y, R * 0.93], 'panel', undefined, 0),
  part(SMILE, [0, FACE_Y - 0.1, R * 0.95], 'panel', [0, 0, Math.PI]),
  // The neckerchief: a band round the neck and a point at the front.
  ring(R * 0.97, 0.045, [0, 1.36, 0], 'skyLow'),
  prism(0.3, 0.24, 0.04, [0, 1.36, R * 0.96], 'skyLow', [0, 0, Math.PI]),
]);

/** The shoulder of the arm that waves (its right, −X); the arm is built round this point. */
export const WAVE_SHOULDER: V3 = [-R * 0.3, 1.35, 0];
export const CACTUS_ARM = merge(arm(-1, 0.45 + R * 0.7, 0.5, [0, 0, 0]));
