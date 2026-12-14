import { describe, expect, it } from 'vitest';
import { dropKeepingRise, rorRiseAfterFirstCrack } from './development-ror';
import { LIGHT_CURVE, LIGHT_STEPS } from './light-profiles.harness';
import { profileTargets } from './profile-targets';
import { withTargets } from './with-targets';

/** RoR rounded to whole °C/min, as the Targets card says it. */
const whole = (rise: ReturnType<typeof rorRiseAfterFirstCrack>) =>
  rise && {
    after: Math.round(rise.afterFirstCrack),
    before: Math.round(rise.beforeFirstCrack),
  };

describe('dropKeepingRise', () => {
  it('keeps the development stretch’s RoR: Light · Curve, 1:45 at 190 → 197 °C', () => {
    expect(dropKeepingRise(190, 197, 105, 35)).toBe(192.3);
    expect(dropKeepingRise(190, 197, 105, 40)).toBe(192.7);
    expect(dropKeepingRise(190, 197, 105, 150)).toBe(200);
  });

  it('keeps the drop when the stretch has no rise, or a development is not above 0', () => {
    expect(dropKeepingRise(197, 197, 105, 35)).toBe(197);
    expect(dropKeepingRise(199, 197, 105, 35)).toBe(197);
    expect(dropKeepingRise(190, 197, 0, 35)).toBe(197);
    expect(dropKeepingRise(190, 197, 105, 0)).toBe(197);
  });
});

describe('rorRiseAfterFirstCrack', () => {
  const lightCurve = profileTargets(LIGHT_CURVE);

  it('says nothing for Light · Curve as it ships: about 4 °C/min after first crack, 7 before', () => {
    expect(rorRiseAfterFirstCrack(LIGHT_CURVE)).toBeUndefined();
  });

  it('says so when Development 0:35 keeps drop at 197 °C: 12 °C/min, up from 7', () => {
    const shorter = withTargets(LIGHT_CURVE, { ...lightCurve, devTimeS: 35 });
    const rise = rorRiseAfterFirstCrack(shorter);
    expect(rise?.afterFirstCrack).toBeCloseTo(12, 6);
    expect(whole(rise)).toEqual({ after: 12, before: 7 });
  });

  it('says nothing when drop moved with it, to 192.3 °C', () => {
    const shorter = withTargets(LIGHT_CURVE, { ...lightCurve, devTimeS: 35, dropC: 192.3 });
    expect(rorRiseAfterFirstCrack(shorter)).toBeUndefined();
  });

  it('says nothing when the rise is gone once rounded as shown: 7.3 after 7.26 reads 7, up from 7', () => {
    const slightly = withTargets(LIGHT_CURVE, { ...lightCurve, devTimeS: 45, dropC: 195.5 });
    expect(rorRiseAfterFirstCrack(slightly)).toBeUndefined();
    // In °F too: 13.2 after 13.06, both 13 °F/min.
    expect(rorRiseAfterFirstCrack(slightly, 'f')).toBeUndefined();
  });

  it('reads a step profile off its planned curve: Light · Steps at 0:35 is 10, up from 7', () => {
    expect(rorRiseAfterFirstCrack(LIGHT_STEPS)).toBeUndefined();
    expect(whole(rorRiseAfterFirstCrack({ ...LIGHT_STEPS, devTimeS: 35 }))).toEqual({
      after: 10,
      before: 7,
    });
  });
});
