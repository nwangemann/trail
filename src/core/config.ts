import type { GaitParams } from './gait.ts';

/**
 * Tunable values for the figure. The character's are elemental's, by way of solar, copied
 * unchanged: the figure must look and move the same in all three apps, and `figure.test.ts`
 * pins its look. (The controller values are not used here; they stay so the block is the same.)
 */
export const CONFIG = {
  character: {
    /** Body height (capsule, end to end) and radius, world units. */
    height: 0.62,
    radius: 0.2,
    /** Speed at which the walk cycle is fully blended in, units/s. */
    walkSpeed: 2.2,
    /** Distance per full walk cycle (two steps). */
    strideLength: 0.9,
    blendRate: 8,
    breathRate: 0.35,
    breathAmount: 0.025,
    bobHeight: 0.035,
    stepSquash: 0.04,
    footLift: 0.06,
    armSwing: 0.7,
    /**
     * Arm gestures (see `core/gait.ts`): holding something overhead (raise from hanging,
     * radians, π straight up; spread; blend rate 1/s), and arms up and out in a hop or fall.
     * The shoulders ride up `armReach` units with the arms fully raised.
     */
    holdRaise: 3.1,
    holdOut: 0.45,
    armReach: 0.09,
    holdRate: 6,
    airRaise: 2.45,
    airOut: 0.6,
    airRiseRate: 22,
    airSettleRate: 7,
    /** Controller (see `core/controller.ts`): top speed in units/s and the Shift fraction. */
    moveSpeed: 2.6,
    slowFactor: 0.4,
    /** Velocity response while keys are held and after release, 1/s. */
    accelRate: 7,
    decelRate: 9,
    /** Turn toward travel direction, 1/s. */
    turnRate: 12,
    /** Lean into turns: amount per (rad/s × units/s), cap in radians, response in 1/s. */
    leanAmount: 0.025,
    maxLean: 0.25,
    leanRate: 10,
    /** Soft edge of the walkable area (see `core/controller.ts`): band width, units, and push, units/s². */
    edgeBand: 0.6,
    edgePush: 6,
  } satisfies GaitParams & Record<string, number>,
  /** How the figure stands in this world. */
  figure: {
    /** Metres per figure unit: the figure (0.7 units from sole to crown) stands 1.33 m tall. */
    scale: 1.9,
  },
} as const;
