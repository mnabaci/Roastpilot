import type { CurvePoint } from '@roastpilot/shared';
import { describe, expect, it } from 'vitest';
import { LIGHT_CURVE } from './light-profiles.harness';
import { monotoneAt } from './monotone-curve';
import { profileTargets } from './profile-targets';
import { withTargets } from './with-targets';

const LIGHT = profileTargets(LIGHT_CURVE);
const points = (pairs: readonly (readonly [number, number])[]): CurvePoint[] =>
  pairs.map(([tS, c]) => ({ tS, c }));

describe('withTargets', () => {
  it('gives the same profile back for the targets it already has', () => {
    expect(withTargets(LIGHT_CURVE, LIGHT)).toBe(LIGHT_CURVE);
  });

  it('Development 1:45 → 0:45 moves drop from 11:03 to 10:03, still at 197 °C', () => {
    const moved = withTargets(LIGHT_CURVE, { ...LIGHT, devTimeS: 45 });
    expect(moved.devTimeS).toBe(45);
    expect(moved.capC).toBe(200);
    expect(moved.curve).toEqual(
      points([
        [0, 180],
        [75, 87],
        [185, 110],
        [305, 150],
        [379, 165],
        [477, 180],
        [558, 190],
        [603, 197],
      ]),
    );
  });

  it('First crack 9:18 → 8:30 stretches dry end → first crack and keeps 1:45 of development', () => {
    const moved = withTargets(LIGHT_CURVE, { ...LIGHT, firstCrack: { tS: 510, c: 190 } });
    // 6:19 is 74/253 of the way from 5:05 to 9:18: 5:05 + 74/253 × 3:25 is 6:04.96, so 6:05;
    // 7:57 is 172/253 of it, 7:24. Neither temperature moves: their share of 150–190 °C is the same.
    expect(moved.curve).toEqual(
      points([
        [0, 180],
        [75, 87],
        [185, 110],
        [305, 150],
        [365, 165],
        [444, 180],
        [510, 190],
        [615, 197],
      ]),
    );
    expect(moved.devTimeS).toBe(105);
  });

  it('Drop 197 → 202 °C raises the last point and sets the cap to 205 °C', () => {
    const moved = withTargets(LIGHT_CURVE, { ...LIGHT, dropC: 202 });
    expect(moved.curve.at(-1)).toEqual({ tS: 663, c: 202 });
    expect(moved.curve.slice(0, -1)).toEqual(LIGHT_CURVE.curve.slice(0, -1));
    expect(moved.capC).toBe(205);
  });

  it('Charge 180 → 190 °C raises the first point; the points before dry end lift by their time share', () => {
    const moved = withTargets(LIGHT_CURVE, { ...LIGHT, chargeC: 190 });
    expect(moved.chargeC).toBe(190);
    // The turning point, 75/305 of the way to dry end, lifts (1 − 75/305) × 10 °C = 7.5 °C.
    expect(moved.curve.slice(0, 4)).toEqual(
      points([
        [0, 190],
        [75, 94.5],
        [185, 113.9],
        [305, 150],
      ]),
    );
    expect(moved.curve.slice(4)).toEqual(LIGHT_CURVE.curve.slice(4));
  });

  it('Dry end 150 → 155 °C moves the points on both sides of it by their share', () => {
    const moved = withTargets(LIGHT_CURVE, { ...LIGHT, dryEnd: { tS: 305, c: 155 } });
    expect(moved.dryEndC).toBe(155);
    expect(moved.curve).toEqual(
      points([
        [0, 180],
        [75, 88.2],
        [185, 113],
        [305, 155],
        [379, 168.1],
        [477, 181.3],
        [558, 190],
        [663, 197],
      ]),
    );
  });

  it('puts in a dry-end point read off the curve when there is none, keeping its shape', () => {
    const noPoint = { ...LIGHT_CURVE, dryEndC: 155 };
    const moved = withTargets(noPoint, { ...profileTargets(noPoint), devTimeS: 104 });
    expect(moved.curve.slice(0, 7)).toEqual(
      points([
        [0, 180],
        [75, 87],
        [185, 110],
        [305, 150],
        [327, 155],
        [379, 165],
        [477, 180],
      ]),
    );
    for (let tS = 0; tS <= 558; tS++) {
      const before = monotoneAt(LIGHT_CURVE.curve, tS)?.c ?? 0;
      const after = monotoneAt(moved.curve, tS)?.c ?? 0;
      expect(Math.abs(after - before)).toBeLessThan(0.5);
    }
  });

  it('puts in a first-crack point read off the curve when there is none', () => {
    const offPoint = { ...LIGHT_CURVE, devTimeS: 100 };
    const moved = withTargets(offPoint, { ...profileTargets(offPoint), devTimeS: 90 });
    expect(moved.curve.slice(-3)).toEqual(
      points([
        [558, 190],
        [563, 190.4],
        [653, 197],
      ]),
    );
  });

  it('lets a hand-set point that rounds onto the second before it give way', () => {
    const crowded = {
      ...LIGHT_CURVE,
      curve: points([
        [0, 180],
        [75, 87],
        [185, 110],
        [305, 150],
        [379, 165],
        [477, 180],
        [558, 190],
        [600, 193],
        [601, 193.1],
        [663, 197],
      ]),
    };
    const moved = withTargets(crowded, { ...LIGHT, devTimeS: 30 });
    expect(moved.curve.slice(-3)).toEqual(
      points([
        [558, 190],
        [570, 193],
        [588, 197],
      ]),
    );
  });

  it('starts over from the targets when the profile’s dry end comes after its first crack', () => {
    const late = { ...LIGHT_CURVE, dryEndC: 195 };
    const moved = withTargets(late, { ...profileTargets(late), dryEnd: { tS: 305, c: 150 } });
    expect(moved.curve).toEqual(
      points([
        [0, 180],
        [75, 87],
        [305, 150],
        [558, 190],
        [663, 197],
      ]),
    );
    expect(moved.dryEndC).toBe(150);
  });

  it('never touches the phases, and keeps a cap set apart from drop until drop changes', () => {
    const capped = { ...LIGHT_CURVE, capC: 204 };
    const moved = withTargets(capped, { ...LIGHT, devTimeS: 90 });
    expect(moved.capC).toBe(204);
    expect(moved.phases).toBe(LIGHT_CURVE.phases);
  });
});
