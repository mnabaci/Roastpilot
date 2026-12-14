import {
  MILESTONE_BACKUP_MARGIN_S,
  MILESTONE_CAP_MARGIN_C,
  PROFILE_LIMITS,
  tempInText,
  type CurvePoint,
} from '@roastpilot/shared';
import { CAP_BELOW_MAX_C } from '../auto/phase-plan';
import type { ProfileTargets } from './profile-targets';

/** The Targets card's cells a problem can belong to. */
export type TargetField =
  'chargeC' | 'dryEndTime' | 'dryEndC' | 'firstCrackTime' | 'firstCrackC' | 'devTime' | 'dropC';

/** One problem with the targets, its temperatures as tokens for `sayInUnit`. */
export interface TargetIssue {
  field: TargetField;
  message: string;
}

/** What the targets are checked against: the curve's turning point and the hottest drop allowed. */
export interface TargetLimits {
  turningPoint: CurvePoint;
  maxDropC: number;
  /** Named in the drop's message when the roaster's limit is the one that applies. */
  roasterName?: string | undefined;
}

/** Drop at most 18:00, so every backup fits under 19:00 (as the milestone builder's). */
const MAX_TOTAL_S = PROFILE_LIMITS.backupS.max - MILESTONE_BACKUP_MARGIN_S;

const clock = (s: number) => `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`;

/**
 * The hottest drop a profile may plan: its cap (drop + 3 °C) within the profile limit and, on a
 * roaster, 5 °C under its max temperature, where Auto would cap it anyway (`withCapUnder`).
 */
export function maxDropC(roasterMaxTempC: number | undefined): number {
  const roasterCapC = (roasterMaxTempC ?? Number.POSITIVE_INFINITY) - CAP_BELOW_MAX_C;
  return Math.min(PROFILE_LIMITS.capC.max, roasterCapC) - MILESTONE_CAP_MARGIN_C;
}

/**
 * The targets' problems, one line each (docs/spec/roast-control.md, Targets lead the curve): dry end
 * after the turning point and before first crack; temperatures rising from dry end to first crack
 * to drop; development 0:30–10:00 and a total of at most 18:00; charge 100–230 °C; the drop under
 * `maxDropC`.
 */
export function checkTargets(
  targets: ProfileTargets,
  { turningPoint, maxDropC: maxDrop, roasterName }: TargetLimits,
): TargetIssue[] {
  const issues: TargetIssue[] = [];
  const issue = (field: TargetField, message: string) => {
    issues.push({ field, message });
  };
  const { chargeC, dryEnd, firstCrack, devTimeS, dropC } = targets;
  const charge = PROFILE_LIMITS.chargeC;
  if (chargeC < charge.min || chargeC > charge.max) {
    issue('chargeC', `Between ${tempInText(charge.min)} and ${tempInText(charge.max)}`);
  }
  if (dryEnd.tS <= turningPoint.tS) {
    issue('dryEndTime', `After the turning point (${clock(turningPoint.tS)})`);
  }
  if (dryEnd.c <= turningPoint.c) {
    issue('dryEndC', `Above the turning point, ${tempInText(turningPoint.c)}`);
  }
  if (firstCrack.tS <= dryEnd.tS) issue('firstCrackTime', `After dry end (${clock(dryEnd.tS)})`);
  if (firstCrack.c <= dryEnd.c) issue('firstCrackC', `Above dry end, ${tempInText(dryEnd.c)}`);
  const dev = PROFILE_LIMITS.devTimeS;
  if (devTimeS < dev.min || devTimeS > dev.max) issue('devTime', 'Between 0:30 and 10:00');
  else if (firstCrack.tS + devTimeS > MAX_TOTAL_S) {
    issue('devTime', `Total at most ${clock(MAX_TOTAL_S)}`);
  }
  if (dropC <= firstCrack.c) issue('dropC', `Above first crack, ${tempInText(firstCrack.c)}`);
  else if (dropC > maxDrop) {
    issue('dropC', `At most ${tempInText(maxDrop)}${roasterName ? ` on ${roasterName}` : ''}`);
  }
  return issues;
}
