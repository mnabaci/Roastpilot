import { dropKeepingRise, rorRiseAfterFirstCrack } from '@roastpilot/core';
import {
  diffToUnit,
  rorSymbol,
  tempPlain,
  type AutoProfile,
  type TemperatureUnit,
} from '@roastpilot/shared';
import { unitReader } from '../../lib/unit-reader';
import type { ProfileDraft } from './profile-draft';

// Development keeps its RoR (docs/spec/roast-control.md, Targets lead the curve): Drop moves with
// Development, and the Targets card says when a plan would raise RoR after first crack.

/**
 * The draft after an edit, with Drop moved so the development stretch keeps its average RoR when
 * Development is the cell edited: drop = first crack + rise × new development ÷ old (`dropKeepingRise`).
 * The rise is measured once, before the first key, and kept while Development is typed, so a half
 * typed time (0:3 on the way to 0:35) never compounds. On a step profile first crack is its last
 * step's end. Any other edit forgets it; a stretch with no rise keeps its drop.
 */
export function keepDevelopmentRise(
  before: ProfileDraft,
  after: ProfileDraft,
  steps: boolean,
): ProfileDraft {
  if (after.devTime === before.devTime || after.dropC !== before.dropC) {
    return after.keptRise ? { ...after, keptRise: undefined } : after;
  }
  const read = unitReader(after.unit, after.exact);
  const firstCrackC = read.temp(
    'firstCrackC',
    steps ? (after.steps.at(-1)?.endC ?? '') : after.firstCrackC,
  );
  const kept = after.keptRise ?? {
    devS: read.clock('devTime', before.devTime),
    riseC: read.temp('dropC', before.dropC) - firstCrackC,
  };
  if (Object.keys(read.errors).length > 0 || kept.riseC <= 0 || kept.devS <= 0) return after;
  const typed = unitReader(after.unit);
  const devS = typed.clock('devTime', after.devTime);
  if (Object.keys(typed.errors).length > 0 || devS <= 0) return { ...after, keptRise: kept };
  const dropC = dropKeepingRise(firstCrackC, firstCrackC + kept.riseC, kept.devS, devS);
  return {
    ...after,
    keptRise: kept,
    dropC: tempPlain(dropC, after.unit),
    // Appended: the drop shown in °F reads back as this exact °C value (draft-units).
    exact: { ...after.exact, temps: [...after.exact.temps, dropC] },
  };
}

/**
 * The Targets card's line when a profile's plan raises RoR after first crack, in whole degrees a
 * minute in `unit`: "RoR rises after first crack (12 °C/min, up from 7) · lower Drop or lengthen
 * Development"; undefined when it doesn't.
 */
export function rorRiseLine(profile: AutoProfile, unit: TemperatureUnit): string | undefined {
  const rise = rorRiseAfterFirstCrack(profile, unit);
  if (!rise) return undefined;
  const whole = (ror: number) => String(Math.round(diffToUnit(ror, unit)));
  return `RoR rises after first crack (${whole(rise.afterFirstCrack)} ${rorSymbol(unit)}, up from ${whole(rise.beforeFirstCrack)}) · lower Drop or lengthen Development`;
}
