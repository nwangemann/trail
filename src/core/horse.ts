/**
 * The horse's small motions, as pure functions of time and of the walk cycle: an idle head dip
 * now and then, a tail that sways and flicks, and legs that step in diagonal pairs.
 */
export const HORSE = {
  /** The head dips once in this many seconds, for `dipSeconds`, by `dipAngle` radians. */
  dipEvery: 8,
  dipSeconds: 1.8,
  dipAngle: (15 * Math.PI) / 180,
  /** The tail sways this far each way, radians, over `tailPeriod` seconds… */
  tailSway: (4 * Math.PI) / 180,
  tailPeriod: 3.1,
  /** …and flicks out to this angle once in `flickEvery` seconds. */
  tailFlick: (10 * Math.PI) / 180,
  flickEvery: 5.3,
  flickSeconds: 0.5,
  /** Peak swing of a leg at a full walk, radians. */
  legSwing: 0.42,
  /** The head nods this much with each step at a full walk, radians. */
  nod: 0.06,
} as const;

/** A smooth bump from 0 up to 1 and back to 0 as `x` goes from 0 to 1; 0 outside. */
function bump(x: number): number {
  return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x) ** 2;
}

/** How far the head is lowered at `time` seconds while standing, radians (0 most of the time). */
export function headDip(time: number): number {
  const into = ((time % HORSE.dipEvery) + HORSE.dipEvery) % HORSE.dipEvery;
  return HORSE.dipAngle * bump(into / HORSE.dipSeconds);
}

/** The tail's angle from rest at `time` seconds, radians: a slow sway, and a flick now and then. */
export function tailSwing(time: number): number {
  const into = ((time % HORSE.flickEvery) + HORSE.flickEvery) % HORSE.flickEvery;
  return (
    HORSE.tailSway * Math.sin((2 * Math.PI * time) / HORSE.tailPeriod) +
    HORSE.tailFlick * bump(into / HORSE.flickSeconds)
  );
}

/** Legs in the order the model keeps them: front left, front right, hind left, hind right. */
export type Leg = 0 | 1 | 2 | 3;

/**
 * The swing of one leg, radians, forward positive, for a walk cycle at `phase` (0 to 1) blended
 * in by `blend` (0 standing, 1 walking). Diagonal pairs move together, as at a trot.
 */
export function legSwing(leg: Leg, phase: number, blend: number): number {
  const diagonal = leg === 0 || leg === 3 ? 0 : Math.PI;
  return HORSE.legSwing * blend * Math.sin(2 * Math.PI * phase + diagonal);
}

/** The nod of the head with the steps: twice per cycle, none while standing. */
export function headNod(phase: number, blend: number): number {
  return HORSE.nod * blend * Math.sin(4 * Math.PI * phase);
}
