import { describe, expect, it } from 'vitest';
import { GUIDE, createGuide, guideSway, guideWave, guideYaw, stepGuide } from './guide.ts';
import { CAMP, STREET, TELEGRAPH } from './layout.ts';

const run = (
  g: ReturnType<typeof createGuide>,
  seconds: number,
  atHome: boolean,
  hovered: Parameters<typeof stepGuide>[2] = null,
) => {
  for (let i = 0; i < seconds * 60; i++) stepGuide(g, atHome, hovered, 1 / 60);
};

const facing = (yaw: number) => [Math.sin(yaw), Math.cos(yaw)] as const;
const toward = (x: number, z: number) => {
  const dx = x - CAMP.cactus[0];
  const dz = z - CAMP.cactus[2];
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l] as const;
};

describe('the cactus guide', () => {
  it('faces the visitor by default and each place when its dock item is hovered', () => {
    const cases = [
      ['career', toward(0, STREET.z)],
      ['projects', toward(CAMP.fire[0], CAMP.fire[2])],
      ['contact', toward(TELEGRAPH.position[0], TELEGRAPH.position[2])],
    ] as const;
    for (const [space, want] of cases) {
      const got = facing(guideYaw(space));
      expect(got[0]).toBeCloseTo(want[0]);
      expect(got[1]).toBeCloseTo(want[1]);
    }
    // The visitor is in front (+Z) and to the right of the cactus, which stands left of the fire.
    expect(facing(guideYaw(null))[1]).toBeGreaterThan(0.8);
    expect(guideYaw('home')).toBe(guideYaw(null));
  });

  it('turns smoothly toward a hovered place and back', () => {
    const g = createGuide();
    run(g, 0.2, true, 'contact');
    expect(g.yaw).not.toBeCloseTo(guideYaw('contact'), 1);
    run(g, 3, true, 'contact');
    expect(g.yaw).toBeCloseTo(guideYaw('contact'), 2);
    run(g, 3, true, null);
    expect(g.yaw).toBeCloseTo(guideYaw(null), 2);
  });

  it('waves once on arriving home, and when the page opens there', () => {
    const g = createGuide();
    stepGuide(g, true, null, 1 / 60);
    expect(g.waving).toBeGreaterThanOrEqual(0);
    run(g, GUIDE.waveSeconds / 2, true);
    expect(guideWave(g).lift).toBeGreaterThan(GUIDE.waveLift * 0.8);
    run(g, GUIDE.waveSeconds, true);
    expect(g.waving).toBe(-1);
    expect(guideWave(g)).toEqual({ lift: 0, swing: 0 });
    // Staying home does not wave again; leaving and coming back does.
    run(g, 5, true);
    expect(g.waving).toBe(-1);
    run(g, 1, false);
    stepGuide(g, true, null, 1 / 60);
    expect(g.waving).toBe(0);
  });

  it('does not wave when the page opens somewhere else', () => {
    const g = createGuide();
    run(g, 1, false);
    expect(g.waving).toBe(-1);
  });

  it('swings the waving arm both ways within its limits', () => {
    const g = createGuide();
    let low = 0;
    let high = 0;
    for (let i = 0; i < GUIDE.waveSeconds * 60; i++) {
      stepGuide(g, true, null, 1 / 60);
      const { swing, lift } = guideWave(g);
      low = Math.min(low, swing);
      high = Math.max(high, swing);
      expect(lift).toBeLessThanOrEqual(GUIDE.waveLift + 1e-9);
    }
    expect(high).toBeGreaterThan(GUIDE.waveSwing * 0.6);
    expect(low).toBeLessThan(-GUIDE.waveSwing * 0.6);
  });

  it('sways a degree and a half each way', () => {
    const g = createGuide();
    let most = 0;
    for (let i = 0; i < 600; i++) {
      stepGuide(g, false, null, 1 / 60);
      most = Math.max(most, Math.abs(guideSway(g)));
    }
    expect(most).toBeCloseTo(GUIDE.sway, 3);
  });

  it('holds still under reduced motion, and faces the place at once', () => {
    const g = createGuide();
    stepGuide(g, true, 'career', 1 / 60, true);
    expect(g.yaw).toBe(guideYaw('career'));
    expect(g.waving).toBe(-1);
    expect(guideSway(g)).toBe(0);
  });
});
