import { curveTargetC, followAimRor, plannedFirstCrackS, STALL } from '@roastpilot/core';
import {
  diffPlain,
  diffToUnit,
  type AutoProfile,
  type CurveFollow,
  type CurvePoint,
  type TemperatureUnit,
} from '@roastpilot/shared';

/**
 * How far BT is from the dashed plan now, °C (today minus the plan). Only from the plan's turning
 * point on: before it the drop after charge differs from roast to roast and means nothing.
 */
export function planDeltaC(
  plan: readonly CurvePoint[],
  elapsedS: number,
  btC: number,
): number | undefined {
  const turningPoint = plan.reduce<CurvePoint | undefined>(
    (low, p) => (low === undefined || p.c < low.c ? p : low),
    undefined,
  );
  if (!turningPoint || elapsedS < turningPoint.tS) return undefined;
  const planC = curveTargetC(plan, elapsedS);
  return planC === undefined ? undefined : btC - planC;
}

export interface AimInput {
  phaseName: string | null;
  firstCracked: boolean;
  /** For a curve phase: seconds since charge, BT and the roaster's curve following. */
  elapsedS?: number;
  btC?: number;
  curveFollow?: CurveFollow;
  /** The RoR's unit: a rate, × 1.8 in °F with no + 32. */
  unit: TemperatureUnit;
}

/**
 * The RoR the running phase aims for: a step's range, "Aim 12–14", or a curve phase's one number
 * now, "Aim 12", worked out as Auto does. Until your first-crack tap nothing aims below the stall
 * guard's 5 °C/min (docs/spec/roast-control.md).
 */
export function rorAimLine(profile: AutoProfile, input: AimInput): string | undefined {
  const { phaseName, firstCracked, elapsedS, btC, curveFollow, unit } = input;
  const heat = profile.phases.find((p) => p.name === phaseName)?.heat;
  if (heat?.mode === 'follow') {
    if (elapsedS === undefined || btC === undefined || !curveFollow) return undefined;
    const aim = followAimRor(profile.curve, curveFollow, {
      elapsedS,
      btC,
      firstCracked,
      plannedFirstCrackS: plannedFirstCrackS(profile),
    });
    return aim === undefined ? undefined : `Aim ${String(Math.round(diffToUnit(aim, unit)))}`;
  }
  if (heat?.mode !== 'target') return undefined;
  const { rorMin, rorMax } = heat;
  const min = firstCracked ? rorMin : Math.min(rorMax, Math.max(rorMin, STALL.tripRor));
  const [low, high] = [diffPlain(min, unit), diffPlain(rorMax, unit)];
  return min === rorMax ? `Aim ${low}` : `Aim ${low}–${high}`;
}
