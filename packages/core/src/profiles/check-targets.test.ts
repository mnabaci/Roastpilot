import { describe, expect, it } from 'vitest';
import { checkTargets, maxDropC } from './check-targets';
import { LIGHT_CURVE } from './light-profiles.harness';
import { profileTargets, turningPoint } from './profile-targets';

const LIGHT = profileTargets(LIGHT_CURVE);
const ON_SKYWALKER = {
  turningPoint: turningPoint(LIGHT_CURVE),
  maxDropC: maxDropC(240),
  roasterName: 'Skywalker',
};

describe('maxDropC', () => {
  it('keeps the cap within the profile limit, and 5 °C under the roaster’s max', () => {
    expect(maxDropC(undefined)).toBe(232);
    expect(maxDropC(240)).toBe(232);
    expect(maxDropC(220)).toBe(212);
  });
});

describe('checkTargets', () => {
  it('finds nothing wrong with Light · Curve', () => {
    expect(checkTargets(LIGHT, ON_SKYWALKER)).toEqual([]);
  });

  it('needs dry end after the turning point and warmer than it', () => {
    expect(checkTargets({ ...LIGHT, dryEnd: { tS: 60, c: 80 } }, ON_SKYWALKER)).toEqual([
      { field: 'dryEndTime', message: 'After the turning point (1:15)' },
      { field: 'dryEndC', message: 'Above the turning point, {temp:87}' },
    ]);
  });

  it('needs first crack after dry end and warmer than it', () => {
    expect(checkTargets({ ...LIGHT, firstCrack: { tS: 300, c: 150 } }, ON_SKYWALKER)).toEqual([
      { field: 'firstCrackTime', message: 'After dry end (5:05)' },
      { field: 'firstCrackC', message: 'Above dry end, {temp:150}' },
    ]);
  });

  it('needs drop warmer than first crack', () => {
    expect(checkTargets({ ...LIGHT, dropC: 185 }, ON_SKYWALKER)).toEqual([
      { field: 'dropC', message: 'Above first crack, {temp:190}' },
    ]);
  });

  it('keeps development within 0:30–10:00 and the whole roast within 18:00', () => {
    expect(checkTargets({ ...LIGHT, devTimeS: 20 }, ON_SKYWALKER)).toEqual([
      { field: 'devTime', message: 'Between 0:30 and 10:00' },
    ]);
    const late = { ...LIGHT, firstCrack: { tS: 900, c: 190 }, devTimeS: 210 };
    expect(checkTargets(late, ON_SKYWALKER)).toEqual([
      { field: 'devTime', message: 'Total at most 18:00' },
    ]);
  });

  it('keeps charge within 100–230 °C', () => {
    expect(checkTargets({ ...LIGHT, chargeC: 90 }, ON_SKYWALKER)).toEqual([
      { field: 'chargeC', message: 'Between {temp:100} and {temp:230}' },
    ]);
  });

  it('keeps the drop under the roaster’s limit, and says which roaster', () => {
    expect(checkTargets({ ...LIGHT, dropC: 233 }, ON_SKYWALKER)).toEqual([
      { field: 'dropC', message: 'At most {temp:232} on Skywalker' },
    ]);
    const cooler = { ...ON_SKYWALKER, maxDropC: maxDropC(220) };
    expect(checkTargets({ ...LIGHT, dropC: 213 }, cooler)).toEqual([
      { field: 'dropC', message: 'At most {temp:212} on Skywalker' },
    ]);
    const noRoaster = { turningPoint: ON_SKYWALKER.turningPoint, maxDropC: maxDropC(undefined) };
    expect(checkTargets({ ...LIGHT, dropC: 233 }, noRoaster)).toEqual([
      { field: 'dropC', message: 'At most {temp:232}' },
    ]);
  });
});
