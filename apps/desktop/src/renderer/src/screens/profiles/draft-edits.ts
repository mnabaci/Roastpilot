import { toUnit, type AutoProfile } from '@roastpilot/shared';
import { formatClock } from '@roastpilot/ui';
import type { ProfileDraft, StepDraft } from './profile-draft';

/** A new step before the last, halfway to it, for you to adjust. */
export function addStep(draft: ProfileDraft): ProfileDraft {
  const before = draft.steps.slice(0, -1);
  const last = draft.steps.at(-1);
  const previous = before.at(-1);
  if (!last) return draft;
  const fromC = Number(previous?.endC ?? draft.dryEndC);
  const toC = Number(last.endC || draft.dropC);
  const step: StepDraft = {
    ...(previous ?? last),
    name: 'New step',
    endC: String(Math.round((fromC + toC) / 2)),
    backup: previous?.backup ?? last.backup,
  };
  return { ...draft, steps: [...before, step, last] };
}

/** Takes a step out; the last stays, as something has to end the roast. */
export function removeStep(draft: ProfileDraft, index: number): ProfileDraft {
  if (index >= draft.steps.length - 1) return draft;
  return { ...draft, steps: draft.steps.filter((_, i) => i !== index) };
}

/** Whether step `index` sits between the Soak and the last step, so it can move. */
export const movable = (draft: ProfileDraft, index: number): boolean =>
  index >= 0 && index < draft.steps.length - 1;

/**
 * Moves step `from` to `to`, values and all. The Soak (kept apart) stays first and the last step
 * stays last; an order that makes no sense is left for the draft's checks to flag.
 */
export function moveStep(draft: ProfileDraft, from: number, to: number): ProfileDraft {
  const step = draft.steps[from];
  if (!step || from === to || !movable(draft, from) || !movable(draft, to)) return draft;
  const rest = draft.steps.filter((_, i) => i !== from);
  return { ...draft, steps: [...rest.slice(0, to), step, ...rest.slice(to)] };
}

export function addPoint(draft: ProfileDraft): ProfileDraft {
  const last = draft.points.at(-1);
  return { ...draft, points: [...draft.points, { time: last?.time ?? '', c: last?.c ?? '' }] };
}

/**
 * Moves point `index` (counted after charge) to whole seconds and whole degrees in the draft's
 * unit (`to` is in °C), staying between its neighbours and under the BT cap, so a drag can't make
 * the profile invalid.
 */
export function movePoint(
  draft: ProfileDraft,
  profile: Pick<AutoProfile, 'curve' | 'capC'>,
  index: number,
  to: { t: number; v: number },
): ProfileDraft {
  const minS = (profile.curve[index]?.tS ?? -1) + 1;
  const maxS = (profile.curve[index + 2]?.tS ?? Infinity) - 1;
  const tS = Math.min(Math.max(Math.round(to.t), minS), maxS);
  const { unit } = draft;
  // Float dust: 220 °C is 428 °F, which must stay under a 220 °C cap.
  const highest = Math.floor(toUnit(profile.capC, unit) + 1e-9);
  const lowest = Math.ceil(toUnit(0, unit));
  const degrees = Math.min(Math.max(Math.round(toUnit(to.v, unit)), lowest), highest);
  return {
    ...draft,
    points: draft.points.map((point, i) =>
      i === index ? { time: formatClock(tS), c: String(degrees) } : point,
    ),
  };
}

export function removePoint(draft: ProfileDraft, index: number): ProfileDraft {
  return { ...draft, points: draft.points.filter((_, i) => i !== index) };
}
