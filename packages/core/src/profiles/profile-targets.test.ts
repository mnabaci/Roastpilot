import { describe, expect, it } from 'vitest';
import { LIGHT_CURVE, LIGHT_STEPS } from './light-profiles.harness';
import { profileTargets, sameTargets, turningPoint } from './profile-targets';

describe('profileTargets', () => {
  it('reads Light · Curve: its points at dry end and first crack, drop its last point', () => {
    expect(profileTargets(LIGHT_CURVE)).toEqual({
      chargeC: 180,
      dryEnd: { tS: 305, c: 150 },
      firstCrack: { tS: 558, c: 190 },
      devTimeS: 105,
      dropC: 197,
    });
  });

  it('reads Light · Steps off its planned curve, which ends at the drop, 3 °C under the cap', () => {
    // Soak 1:00 then Heat on 4:20 to 150 °C; first crack where To first crack ends, 9:46.
    expect(profileTargets(LIGHT_STEPS)).toEqual({
      chargeC: 180,
      dryEnd: { tS: 320, c: 150 },
      firstCrack: { tS: 586, c: 191 },
      devTimeS: 105,
      dropC: 197,
    });
  });

  it('reads first crack off the smooth curve when no point is there, to 0.1 °C', () => {
    expect(profileTargets({ ...LIGHT_CURVE, devTimeS: 100 }).firstCrack).toEqual({
      tS: 563,
      c: 190.4,
    });
  });

  it('reads dry end where the smooth curve first climbs to it, to the second', () => {
    expect(profileTargets({ ...LIGHT_CURVE, dryEndC: 155 }).dryEnd).toEqual({ tS: 327, c: 155 });
  });

  it('puts dry end halfway from the turning point to first crack when the curve never gets there', () => {
    expect(profileTargets({ ...LIGHT_CURVE, dryEndC: 199 }).dryEnd).toEqual({ tS: 317, c: 152.9 });
  });
});

describe('turningPoint', () => {
  it('is the lowest point of the planned curve, curve or steps', () => {
    expect(turningPoint(LIGHT_CURVE)).toEqual({ tS: 75, c: 87 });
    expect(turningPoint(LIGHT_STEPS)).toEqual({ tS: 75, c: 87 });
  });
});

describe('sameTargets', () => {
  it('compares every value', () => {
    const targets = profileTargets(LIGHT_CURVE);
    expect(sameTargets(targets, { ...targets })).toBe(true);
    expect(sameTargets(targets, { ...targets, firstCrack: { tS: 558, c: 190.1 } })).toBe(false);
  });
});
