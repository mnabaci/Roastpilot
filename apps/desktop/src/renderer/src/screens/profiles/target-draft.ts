import {
  checkTargets,
  profileTargets,
  sameTargets,
  turningPoint,
  withTargets,
  type ProfileTargets,
} from '@roastpilot/core';
import { tempPlain, tempSymbol, type AutoProfile, type CurvePoint } from '@roastpilot/shared';
import { formatClock } from '@roastpilot/ui';
import { unitReader } from '../../lib/unit-reader';
import { isStepProfile, type DropLimit, type ProfileDraft } from './profile-draft';

// Targets lead the curve (docs/spec/roast-control.md): a curve profile's points follow its target
// cells; on either kind, dry end is one value with the step that ends there.

/** A curve profile's target cells read to °C and seconds; undefined while one isn't readable yet. */
function typedTargets(draft: ProfileDraft): ProfileTargets | undefined {
  const read = unitReader(draft.unit, draft.exact);
  const targets = {
    chargeC: read.temp('chargeC', draft.chargeC),
    dryEnd: {
      tS: read.clock('dryEndTime', draft.dryEndTime),
      c: read.temp('dryEndC', draft.dryEndC),
    },
    firstCrack: {
      tS: read.clock('firstCrackTime', draft.firstCrackTime),
      c: read.temp('firstCrackC', draft.firstCrackC),
    },
    devTimeS: read.clock('devTime', draft.devTime),
    dropC: read.temp('dropC', draft.dropC),
  };
  return Object.keys(read.errors).length === 0 ? targets : undefined;
}

/**
 * The profile as its points were last shaped: charge, dry end and development as `applied`, then
 * the points; undefined while a point isn't readable or the points don't go forward in time.
 */
function shapedProfile(draft: ProfileDraft, base: AutoProfile): AutoProfile | undefined {
  const read = unitReader(draft.unit, draft.exact);
  const { applied } = draft;
  const curve: CurvePoint[] = [
    { tS: 0, c: applied.chargeC },
    ...draft.points.map((point, i) => ({
      tS: read.clock(`points.${String(i)}.time`, point.time),
      c: read.temp(`points.${String(i)}.c`, point.c),
    })),
  ];
  const forward = curve.every((point, i) => i === 0 || point.tS > (curve[i - 1]?.tS ?? 0));
  if (Object.keys(read.errors).length > 0 || !forward) return undefined;
  return {
    ...base,
    chargeC: applied.chargeC,
    dryEndC: applied.dryEnd.c,
    devTimeS: applied.devTimeS,
    curve,
  };
}

/** The draft remembering `targets` as applied, their °C values read back exactly (draft-units). */
function withApplied(draft: ProfileDraft, targets: ProfileTargets, temps: number[]): ProfileDraft {
  return {
    ...draft,
    applied: targets,
    // Appended: a saved value that shows the same keeps reading as itself.
    exact: { ...draft.exact, temps: [...draft.exact.temps, ...temps] },
  };
}

/**
 * A curve profile's draft with its points following its target cells: when the cells say new
 * targets that pass their checks, the points move and stretch to them (`withTargets`); when a
 * hand-set point moved instead, the cells read the targets off the curve again. A half-typed or
 * failing target, or an unreadable point, leaves the draft as it is, the cell saying why. A step
 * profile's draft is returned as it is.
 */
export function settleTargets(
  draft: ProfileDraft,
  base: AutoProfile,
  limit: DropLimit,
): ProfileDraft {
  if (isStepProfile(base)) return draft;
  const shaped = shapedProfile(draft, base);
  const typed = typedTargets(draft);
  if (!shaped || !typed) return draft;
  const { unit } = draft;
  if (!sameTargets(typed, draft.applied)) {
    const limits = { turningPoint: turningPoint(shaped), ...limit };
    if (checkTargets(typed, limits).length > 0) return draft;
    const { curve } = withTargets(shaped, typed);
    return {
      ...withApplied(draft, typed, [...curve.map((p) => p.c), typed.firstCrack.c, typed.dropC]),
      points: curve.slice(1).map((p) => ({ time: formatClock(p.tS), c: tempPlain(p.c, unit) })),
    };
  }
  const read = profileTargets(shaped);
  if (sameTargets(read, draft.applied)) return draft;
  return {
    ...withApplied(draft, read, [read.dryEnd.c, read.firstCrack.c, read.dropC]),
    dryEndTime: formatClock(read.dryEnd.tS),
    dryEndC: tempPlain(read.dryEnd.c, unit),
    firstCrackTime: formatClock(read.firstCrack.tS),
    firstCrackC: tempPlain(read.firstCrack.c, unit),
    dropC: tempPlain(read.dropC, unit),
  };
}

/**
 * A profile's dry end and the step that ends at it (its Ends cell reads the same as Dry end) as
 * one value, on step and curve profiles alike: an edit to either sets both. With no such step, Dry
 * end is only itself. After steps were added, removed or moved, nothing is linked for that edit.
 */
export function linkDryEnd(before: ProfileDraft, after: ProfileDraft): ProfileDraft {
  const index = before.steps.findIndex((step) => step.endC.trim() === before.dryEndC.trim());
  const was = before.steps[index];
  const now = after.steps[index];
  if (!was || now?.name !== was.name || before.steps.length !== after.steps.length) {
    return after;
  }
  if (after.dryEndC !== before.dryEndC) {
    return {
      ...after,
      steps: after.steps.map((step, i) => (i === index ? { ...step, endC: after.dryEndC } : step)),
    };
  }
  return now.endC === was.endC ? after : { ...after, dryEndC: now.endC };
}

/**
 * Which of a curve profile's points (counted after charge) are targets, set in the Targets card and
 * locked elsewhere: the points at dry end and first crack, and drop, the last.
 */
export function targetPointIndexes(draft: ProfileDraft): ReadonlySet<number> {
  const times = new Set([draft.applied.dryEnd.tS, draft.applied.firstCrack.tS].map(formatClock));
  const last = draft.points.length - 1;
  return new Set(
    draft.points.flatMap((point, i) => (i === last || times.has(point.time.trim()) ? [i] : [])),
  );
}

/**
 * The folded Targets card's line: "180 °C charge · dry end 5:05 at 150 °C · first crack 9:18 at
 * 190 °C · 1:45 development · drop at 197 °C · 11:03"; a step profile's has no times but Total.
 */
export function targetsSummary(draft: ProfileDraft, totalS: number | undefined): string {
  const temp = (text: string) => `${text.trim()} ${tempSymbol(draft.unit)}`;
  const has = (text: string) => text.trim() !== '';
  const dryEnd = has(draft.dryEndTime)
    ? `dry end ${draft.dryEndTime.trim()} at ${temp(draft.dryEndC)}`
    : `dry end at ${temp(draft.dryEndC)}`;
  return [
    has(draft.chargeC) && `${temp(draft.chargeC)} charge`,
    has(draft.dryEndC) && dryEnd,
    has(draft.firstCrackTime) &&
      has(draft.firstCrackC) &&
      `first crack ${draft.firstCrackTime.trim()} at ${temp(draft.firstCrackC)}`,
    has(draft.devTime) && `${draft.devTime.trim()} development`,
    has(draft.dropC) && `drop at ${temp(draft.dropC)}`,
    totalS !== undefined && formatClock(totalS),
  ]
    .filter(Boolean)
    .join(' · ');
}
