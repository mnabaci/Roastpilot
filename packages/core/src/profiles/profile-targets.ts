import type { AutoProfile, CurvePoint } from '@roastpilot/shared';
import { plannedCurve } from '../auto/steps-curve';
import { monotoneAt } from './monotone-curve';

/**
 * What a profile's Targets card edits, in °C and seconds since charge (docs/spec/roast-control.md,
 * Targets lead the curve). Total is first crack + development, so it has no value of its own.
 */
export interface ProfileTargets {
  chargeC: number;
  dryEnd: CurvePoint;
  firstCrack: CurvePoint;
  devTimeS: number;
  dropC: number;
}

/** To 0.1 °C, as the editor keeps a temperature. */
export const tenthC = (c: number): number => Math.round(c * 10) / 10;

/** The lowest point of a profile's planned curve (the first, of two as low): its turning point. */
export function turningPoint(profile: AutoProfile): CurvePoint {
  return plannedCurve(profile).reduce((low, point) => (point.c < low.c ? point : low));
}

/** When the smooth curve first climbs to `c` after `low`, in seconds; undefined if it never does. */
function smoothTimeAtC(
  curve: readonly CurvePoint[],
  low: CurvePoint,
  c: number,
): number | undefined {
  for (let i = curve.indexOf(low) + 1; i < curve.length; i++) {
    const from = curve[i - 1];
    const to = curve[i];
    if (!from || !to || from.c >= c || to.c < c) continue;
    if (to.c === c) return to.tS;
    // The smooth curve never overshoots between two points, so it crosses `c` once in here.
    let early = from.tS;
    let late = to.tS;
    for (let halving = 0; halving < 40; halving++) {
      const mid = (early + late) / 2;
      if ((monotoneAt(curve, mid)?.c ?? c) < c) early = mid;
      else late = mid;
    }
    return (early + late) / 2;
  }
  return undefined;
}

/**
 * A profile's targets, read from what it already stores: charge; dry end where the smooth planned
 * curve first climbs to `dryEndC` after the turning point (halfway from the turning point to first
 * crack if it never does); first crack on the curve at drop − development; drop the planned
 * curve's last point (a step profile's ends 3 °C under its cap, `plannedCurve`).
 */
export function profileTargets(profile: AutoProfile): ProfileTargets {
  const curve = plannedCurve(profile);
  const low = turningPoint(profile);
  const drop = curve.at(-1) ?? low;
  const firstCrackS = drop.tS - profile.devTimeS;
  const cAt = (tS: number) => tenthC(monotoneAt(curve, tS)?.c ?? drop.c);
  const dryEndS = smoothTimeAtC(curve, low, profile.dryEndC);
  const midS = Math.round((low.tS + firstCrackS) / 2);
  return {
    chargeC: profile.chargeC,
    dryEnd:
      dryEndS === undefined
        ? { tS: midS, c: cAt(midS) }
        : { tS: Math.round(dryEndS), c: profile.dryEndC },
    firstCrack: { tS: firstCrackS, c: cAt(firstCrackS) },
    devTimeS: profile.devTimeS,
    dropC: drop.c,
  };
}

/** Whether two sets of targets hold the same values. */
export function sameTargets(a: ProfileTargets, b: ProfileTargets): boolean {
  return (
    a.chargeC === b.chargeC &&
    a.dryEnd.tS === b.dryEnd.tS &&
    a.dryEnd.c === b.dryEnd.c &&
    a.firstCrack.tS === b.firstCrack.tS &&
    a.firstCrack.c === b.firstCrack.c &&
    a.devTimeS === b.devTimeS &&
    a.dropC === b.dropC
  );
}
