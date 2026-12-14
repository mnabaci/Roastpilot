import type { AutoProfile } from '@roastpilot/shared';
import { plannedCurve } from '../auto/steps-curve';
import { monotoneAt } from './monotone-curve';
import { profileTargets, tenthC } from './profile-targets';

/** The planned RoR before first crack is read over this long, as a roaster reads it. */
const BEFORE_FIRST_CRACK_S = 60;

/**
 * Drop's temperature when development changes from `oldDevS` to `newDevS`, so the development
 * stretch keeps its average RoR (docs/spec/roast-control.md, Targets lead the curve), to 0.1 °C. A
 * stretch with no rise keeps its drop.
 */
export function dropKeepingRise(
  firstCrackC: number,
  dropC: number,
  oldDevS: number,
  newDevS: number,
): number {
  const riseC = dropC - firstCrackC;
  if (riseC <= 0 || oldDevS <= 0 || newDevS <= 0) return dropC;
  return tenthC(firstCrackC + (riseC * newDevS) / oldDevS);
}

/** A planned RoR that rises after first crack, in °C/min: over development, and the minute before. */
export interface RorRise {
  afterFirstCrack: number;
  beforeFirstCrack: number;
}

/**
 * Whether a profile's plan raises RoR after first crack: its average over development (drop − first
 * crack temp over development time) above the planned curve's over the minute before first crack.
 * Undefined when it doesn't.
 */
export function rorRiseAfterFirstCrack(profile: AutoProfile): RorRise | undefined {
  const { firstCrack, devTimeS, dropC } = profileTargets(profile);
  const curve = plannedCurve(profile);
  const before = monotoneAt(curve, Math.max(0, firstCrack.tS - BEFORE_FIRST_CRACK_S));
  const at = monotoneAt(curve, firstCrack.tS);
  if (!before || !at || devTimeS <= 0) return undefined;
  const beforeFirstCrack = ((at.c - before.c) * 60) / BEFORE_FIRST_CRACK_S;
  const afterFirstCrack = ((dropC - firstCrack.c) * 60) / devTimeS;
  return afterFirstCrack > beforeFirstCrack ? { afterFirstCrack, beforeFirstCrack } : undefined;
}
