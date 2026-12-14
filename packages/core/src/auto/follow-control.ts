import type { AutoProfile, CurveFollow, CurvePoint, PhaseHeat } from '@roastpilot/shared';
import { curveRorAt, curveTargetC } from './curve';
import { FULL_PCT, type OutputController } from './output-controller';
import { Pid } from './pid';
import { STALL } from './stall-guard';

/** The RoR a curve phase may aim for, in °C/min: never a fall, never a runaway. */
export const FOLLOW_AIM_ROR = { min: 0, max: 30 } as const;

export interface FollowAimInput {
  /** Seconds since charge. */
  elapsedS: number;
  /** Settled BT. */
  btC: number;
  firstCracked: boolean;
  /**
   * The planned first crack, in seconds since charge (the curve at drop − development). Until your
   * tap the look-ahead reads no further than it; without one it reads the whole curve.
   */
  plannedFirstCrackS?: number | undefined;
}

/**
 * Where a profile's curve plans first crack, in seconds since charge: its last point (the drop)
 * less development, as `profileTargets` reads a curve profile. Undefined with no curve.
 */
export function plannedFirstCrackS(
  profile: Pick<AutoProfile, 'curve' | 'devTimeS'>,
): number | undefined {
  const dropS = profile.curve.at(-1)?.tS;
  if (dropS === undefined) return undefined;
  const firstCrackS = dropS - profile.devTimeS;
  return Number.isFinite(firstCrackS) ? firstCrackS : undefined;
}

/** The curve up to its planned first crack, worked out once per curve: Auto reads it every second. */
const preCrackByCurve = new WeakMap<
  readonly CurvePoint[],
  { firstCrackS: number; points: readonly CurvePoint[] }
>();

/**
 * The curve cut at the planned first crack, its last point there: a smooth curve through it ends
 * on the last section's slope, so the development stretch after it doesn't bend the pace into
 * first crack. The whole curve when there is too little before it to cut.
 */
function preCrackCurve(curve: readonly CurvePoint[], firstCrackS: number): readonly CurvePoint[] {
  const known = preCrackByCurve.get(curve);
  if (known?.firstCrackS === firstCrackS) return known.points;
  const crackC = curveTargetC(curve, firstCrackS);
  const before = curve.filter((point) => point.tS < firstCrackS);
  const points =
    crackC === undefined || before.length === 0 || firstCrackS >= (curve.at(-1)?.tS ?? 0)
      ? curve
      : [...before, { tS: firstCrackS, c: crackC }];
  preCrackByCurve.set(curve, { firstCrackS, points });
  return points;
}

/**
 * The RoR a curve phase aims for now (docs/spec/roast-control.md, Heat control): the curve's own RoR
 * `lookAheadS` ahead, plus `pullPerC` for each °C BT is behind the curve (less when ahead), kept in
 * range and, until your first-crack tap, never below the stall guard's. Until the tap the
 * look-ahead stops at the planned first crack and reads the pre-crack slope there (roast 19,
 * 2026-12-14). Undefined with no curve.
 */
export function followAimRor(
  curve: readonly CurvePoint[],
  tuning: Pick<CurveFollow, 'lookAheadS' | 'pullPerC'>,
  { elapsedS, btC, firstCracked, plannedFirstCrackS }: FollowAimInput,
): number | undefined {
  const curveC = curveTargetC(curve, elapsedS);
  const aheadS = elapsedS + tuning.lookAheadS;
  const curveRor =
    firstCracked || plannedFirstCrackS === undefined
      ? curveRorAt(curve, aheadS)
      : curveRorAt(preCrackCurve(curve, plannedFirstCrackS), Math.min(aheadS, plannedFirstCrackS));
  if (curveC === undefined || curveRor === undefined || !Number.isFinite(btC)) return undefined;
  const aim = curveRor + tuning.pullPerC * (curveC - btC);
  const floor = firstCracked ? FOLLOW_AIM_ROR.min : STALL.tripRor;
  return Math.min(FOLLOW_AIM_ROR.max, Math.max(floor, aim));
}

/** `from` moved towards `to` by at most `maxStep`. */
function slew(from: number, to: number, maxStep: number): number {
  return Math.min(from + maxStep, Math.max(from - maxStep, to));
}

/**
 * A curve phase: aims at its heat estimate, and a RoR PID trims it within its limit to hold the
 * aim, the heater moving at most `slewPctPer10s` per 10 s either way (ADR 0016). After another
 * curve phase it starts `fromPct`, where that one left the heater, and slews on from there.
 * `plannedFirstCrackS` is where the aim's look-ahead stops until your tap (`followAimRor`).
 */
export function followControl(
  heat: Extract<PhaseHeat, { mode: 'follow' }>,
  tuning: CurveFollow,
  curve: readonly CurvePoint[],
  fromPct: number = heat.pct,
  plannedFirstCrackS?: number,
): OutputController {
  const pid = new Pid(tuning.gains);
  let heater = fromPct;
  let ceiling = Math.min(FULL_PCT, heat.pct + tuning.limitPct);
  let reachedAim = false;
  return {
    get maxed() {
      return heater >= ceiling;
    },
    next: ({ elapsedS, dtS, btC, ror, stallTripped, firstCracked }) => {
      if (ror === undefined || !Number.isFinite(ror) || btC === undefined) return heater;
      const aim = followAimRor(curve, tuning, {
        elapsedS,
        btC,
        firstCracked,
        plannedFirstCrackS,
      });
      if (aim === undefined) return heater;
      // The climb out of the turning point would pin the correction: it waits for RoR to arrive.
      if (ror >= Math.min(aim, STALL.tripRor)) reachedAim = true;
      const max = stallTripped
        ? Math.max(tuning.limitPct, STALL.extraHeatLimitPct)
        : tuning.limitPct;
      ceiling = Math.min(FULL_PCT, heat.pct + max);
      const correction =
        reachedAim || stallTripped ? pid.update(aim - ror, dtS, { min: -tuning.limitPct, max }) : 0;
      const wanted = Math.min(FULL_PCT, Math.max(0, heat.pct + correction));
      const stepS = Number.isFinite(dtS) && dtS > 0 ? dtS : 0;
      heater = slew(heater, wanted, (tuning.slewPctPer10s * stepS) / 10);
      return heater;
    },
  };
}
