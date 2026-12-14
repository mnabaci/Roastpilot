# Profile Targets Lead the Curve Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (- [ ]) syntax for tracking.

**Goal:** A profile's Targets card holds six values (charge, dry end, first crack, development, drop, and Total shown), and the curve, the linked step and the preview chart follow them, with nothing to keep in sync by hand.

**Architecture:** Pure functions in `packages/core/src/profiles` read targets off a stored profile (`profileTargets`), move a curve profile's points to new targets by stretching (`withTargets`) and check targets (`checkTargets`). The Profiles editor keeps targets as typed cells in its `ProfileDraft`; `target-draft.ts` applies them to the draft's points as you type (curve profiles) or links dry end to its step (step profiles), and `fromDraft` turns Drop into the cap. The preview draws every target with markers, the phase bands and a new RoastChart `level-line` aid for the cap.

**Tech Stack:** TypeScript, React 19, zod, vitest + Testing Library, uPlot (through RoastChart), pnpm workspaces (run through `corepack pnpm`).

Design: `docs/superpowers/specs/2026-12-14-profile-targets-design.md`.

## Global Constraints

- Six targets: Charge, Dry end (time + temp), First crack (time + temp), Development, Drop temp, Total (shown, not edited: first crack + development).
- Cap = drop + 3 °C (`MILESTONE_CAP_MARGIN_C`); never entered, drawn on the chart.
- No schema or migration change: profiles keep storing curve points, `devTimeS`, `capC` and `dryEndC`.
- Auto, saved roasts' profile copies and profile files are unchanged. In `packages/core/src/auto/` only `steps-curve.ts` (`plannedCurve`, the charts' planned curve, which Auto doesn't read) changes: a step profile's planned curve ends at the drop (cap − 3 °C), user-approved.
- Limits: development 0:30–10:00, total ≤ 18:00, charge 100–230 °C.
- `corepack pnpm check` must pass before every commit (format check, lint with `--max-warnings 0`, typecheck, knip, vitest).
- knip: export only what is used; a module export used only by its test is fine, but `packages/core/src/index.ts` exports something only when another workspace imports it (so index exports are added in the task that first uses them).
- A new UI component in `packages/ui` needs `docs/design-system/components/<Name>/README.md` + `preview.html` + a story + a test and an entry in the design-system README list. This plan adds no new `packages/ui` component; it changes RoastChart, so its README, `preview.html`, story and test change in the same task.
- No hex colours or magic sizes in UI code: design tokens and Tailwind spacing only.
- UI tests never `vi.mock`; they inject dependencies.
- Commit types: build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test, lower-case subjects (commitlint).
- Every commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Specs in `docs/spec/` change in the same branch when behaviour changes; CHANGELOG gets an Unreleased entry.
- Never write the machine's account name or an absolute `/Users/...` path in anything committed.

## File Structure

| File                                                                         | Action | Responsibility                                                                                                                                                     |
| ---------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/core/src/auto/steps-curve.ts` (+ test)                             | Modify | `plannedCurve`: a step profile's planned curve ends at the drop (cap − 3 °C), not the cap                                                                          |
| `packages/core/src/profiles/light-profiles.harness.ts`                       | Create | Light · Curve and Light · Steps as test fixtures for core (core can't import `drivers`)                                                                            |
| `packages/core/src/profiles/profile-targets.ts`                              | Create | `ProfileTargets`, `profileTargets`, `turningPoint`, `sameTargets`, `tenthC`                                                                                        |
| `packages/core/src/profiles/profile-targets.test.ts`                         | Create | Reading targets                                                                                                                                                    |
| `packages/core/src/profiles/with-targets.ts`                                 | Create | `withTargets`: move and stretch a curve profile's points, insert missing dry-end/FC points                                                                         |
| `packages/core/src/profiles/with-targets.test.ts`                            | Create | The design's worked examples, insertion, round trip                                                                                                                |
| `packages/core/src/profiles/check-targets.ts`                                | Create | `checkTargets`, `maxDropC`, `TargetField`, `TargetIssue`, `TargetLimits`                                                                                           |
| `packages/core/src/profiles/check-targets.test.ts`                           | Create | Every check                                                                                                                                                        |
| `packages/core/src/index.ts`                                                 | Modify | Export the functions the app uses (Tasks 5 and 6)                                                                                                                  |
| `apps/desktop/src/renderer/src/screens/profiles/profile-draft.ts`            | Modify | Draft holds target cells (`dryEndTime`, `firstCrackTime`, `firstCrackC`, `dropC`, `applied`); `capC` cell goes; `fromDraft` checks targets and sets cap = drop + 3 |
| `apps/desktop/src/renderer/src/screens/profiles/profile-draft.test.ts`       | Modify | Drop instead of BT cap; target checks                                                                                                                              |
| `apps/desktop/src/renderer/src/screens/profiles/draft-units.ts` (+ test)     | Modify | Convert the new temperature cells between units                                                                                                                    |
| `apps/desktop/src/renderer/src/screens/profiles/draft-edits.ts` (+ test)     | Modify | `addStep` falls back to `dropC`; `addPoint` inserts before drop (Task 9)                                                                                           |
| `apps/desktop/src/renderer/src/screens/profiles/use-profile-draft.ts`        | Modify | The active roaster's `DropLimit`; edited-ness ignores `exact`                                                                                                      |
| `apps/desktop/src/renderer/src/screens/profiles/target-draft.ts`             | Create | `settleTargets`, `linkDryEnd`, `targetPointIndexes`, `targetsSummary`                                                                                              |
| `apps/desktop/src/renderer/src/screens/profiles/target-draft.test.ts`        | Create | Draft-level target behaviour                                                                                                                                       |
| `apps/desktop/src/renderer/src/screens/profiles/TargetFields.tsx`            | Create | The Targets card's fields (replaces `TopValues.tsx`)                                                                                                               |
| `apps/desktop/src/renderer/src/screens/profiles/TopValues.tsx`               | Delete | Replaced by `TargetFields.tsx`                                                                                                                                     |
| `apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx`           | Modify | Wire targets, Total, summary, preview aids, Fine-tune curve card, hand-set-only drag                                                                               |
| `apps/desktop/src/renderer/src/screens/profiles/CurvePointsTable.tsx`        | Modify | Target points locked, "Set in Targets"                                                                                                                             |
| `apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx`     | Modify | Drop replaces BT cap; new behaviour tests                                                                                                                          |
| `apps/desktop/src/renderer/src/screens/profiles/profile-preview.ts` (+ test) | Modify | Markers for every target, phase bands, cap level line                                                                                                              |
| `apps/desktop/src/renderer/src/screens/roast/roast-chart-data.ts`            | Modify | `phaseBandList`, shared by the Roast screen and the preview                                                                                                        |
| `apps/desktop/src/renderer/src/screens/roast/roast-view.ts`                  | Modify | Use `phaseBandList` (refactor, same output)                                                                                                                        |
| `packages/ui/src/components/roast-chart/chart-layer.ts`                      | Modify | `LevelLineLayer` aid                                                                                                                                               |
| `packages/ui/src/components/roast-chart/display-units.ts` (+ test)           | Modify | Level line in °F                                                                                                                                                   |
| `packages/ui/src/components/roast-chart/draw-aids.ts`                        | Modify | `drawLevelLines`; `aidsTop` counts level lines                                                                                                                     |
| `packages/ui/src/components/roast-chart/uplot-options.ts`                    | Modify | Draw level lines                                                                                                                                                   |
| `packages/ui/src/components/RoastChart.test.tsx`, `RoastChart.stories.tsx`   | Modify | Level line test and story                                                                                                                                          |
| `docs/design-system/components/RoastChart/README.md`, `preview.html`         | Modify | Level line replaces the documented, never-built "Drop 212 °C" line                                                                                                 |
| `docs/design-system/README.md`                                               | Modify | Profile editor layout: Targets, Fine-tune curve                                                                                                                    |
| `docs/spec/roast-control.md`, `docs/spec/ui.md`                              | Modify | Targets lead the curve; Profiles screen                                                                                                                            |
| `CHANGELOG.md`                                                               | Modify | Unreleased entry                                                                                                                                                   |
| `docs/images/*.png`                                                          | Modify | Regenerated by `pnpm screenshots` if the Profiles scene changed                                                                                                    |

## Decisions (user-approved where marked) and where the design was silent or off

- **First crack 9:18 → 8:30** moves 6:19 165 °C to **6:05** (share 74/253 of 3:25 is 59.96 s), not "about 6:02"; 7:57 180 °C goes to 7:24.
- **Temperature share in the charge → dry end stretch (user-approved):** the turning point is below both charge and dry end, so its "share of the rise" is undefined (literally applied, Charge 180 → 190 °C would drop the turning point 21 °C). A point outside its stretch's temperatures moves by the stretch ends' changes weighted by its time share: Charge 180 → 190 °C lifts the turning point 87 → 94.5 °C, as the user accepted.
- **A step profile's planned curve ends at the drop (user-approved):** `plannedCurve` ends at cap − 3 °C (197 °C on Light · Steps) instead of the cap, so Drop reads off the curve's last point on both profile kinds. Its callers and what changes for them: the Profiles preview and the Roast screen's dashed plan and "vs plan" line (`useRunningPlan`, `screens/roast/use-active-profile.ts`) end 3 °C lower; History's plan line (`screens/history/saved-roast-chart.ts`) too; the roast report's plan check (`history/roast-report/plan-check.ts`) compares a step roast's drop and its last stretch against 197 °C instead of 200 °C; `plannedDropS` (time) and `plannedTurningPointC` don't change; Auto never reads it. No existing test outside `steps-curve.test.ts` asserts the cap as a step plan's last point (searched: roast, history, roast-report and chart tests).
- **Roaster limit:** Skywalker's 240 °C max gives a 235 °C cap (Auto keeps the cap 5 °C under max, `withCapUnder`) so drop ≤ 232 °C; the message is "At most 232 °C on Skywalker".
- **Charge** is drawn as a "Charge" marker line like the Roast screen's, not a dot.
- **Dragging** works on hand-set points only; dry end, first crack and drop points move with the Targets card.
- **Dry end is one value with its step on both profile kinds (user-approved):** the step whose Ends °C equals the dry-end temperature (Heat on on Light · Steps and on Light · Curve) changes with Dry end and changes it; with no such step, Dry end sets only `dryEndC`. On a curve profile the dry-end point moves with it. The link is text-level in the editor draft (`linkDryEnd`), not a core function, because the editor edits typed cells.
- **Total ≤ 18:00** shows on the Development cell.
- **A saved cap that isn't drop + 3** is kept until Drop changes, so reading and applying unchanged targets changes nothing.
- **Add point** inserts before drop (halfway from the point before) so drop stays the last point.

---

## Task 1: A step profile's planned curve ends at the drop

**Files:**

- Modify: `packages/core/src/auto/steps-curve.ts` (imports line 1; doc comment lines 4–8; the return, line 19)
- Test: `packages/core/src/auto/steps-curve.test.ts:38-46`

**Interfaces:**

- Consumes: `MILESTONE_CAP_MARGIN_C` (`@roastpilot/shared`).
- Produces: `plannedCurve(profile: AutoProfile): readonly CurvePoint[]`, signature unchanged; a step profile's last point is now `{ tS: planned drop, c: capC − MILESTONE_CAP_MARGIN_C }`.
- Callers (all keep working; only the step plan's end temperature moves): `profile-preview.ts` (Profiles preview), `use-active-profile.ts` `useRunningPlan` (Roast screen dashed plan and "vs plan"), `saved-roast-chart.ts` (History's plan line), `plan-check.ts` (roast report), `roast-end.ts` (`plannedDropS`, `plannedTurningPointC`: unchanged values), and `profileTargets` (Task 2).

- [ ] **Step 1: Write the failing test**

In `packages/core/src/auto/steps-curve.test.ts`, replace the first test with:

```ts
it('runs charge, turning point, each step, then the drop at the planned drop, 3 °C under the cap', () => {
  expect(plannedCurve(PROFILE)).toEqual([
    { tS: 0, c: 180 },
    { tS: 64, c: 92 },
    { tS: 305, c: 150 },
    { tS: 399, c: 191 },
    { tS: 489, c: 197 },
  ]);
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `corepack pnpm exec vitest run packages/core/src/auto/steps-curve.test.ts`
Expected: FAIL, the last point is `{ tS: 489, c: 200 }`, expected `{ tS: 489, c: 197 }`.

- [ ] **Step 3: End at the drop**

In `packages/core/src/auto/steps-curve.ts`, change the first import to `import { MILESTONE_CAP_MARGIN_C, type AutoProfile, type CurvePoint } from '@roastpilot/shared';`, replace the doc comment of `plannedCurve` with:

```ts
/**
 * A step profile's planned curve, for the charts: charge and the turning point as written, each
 * step's end at its planned time, then the drop at the planned drop, the BT cap less its margin (the
 * Targets card's Drop; docs/spec/roast-control.md). A profile with no `target` steps keeps the curve
 * it was given.
 */
```

and replace `return [...opening, ...steps, { tS: atS + profile.devTimeS, c: profile.capC }];` with:

```ts
const dropC = profile.capC - MILESTONE_CAP_MARGIN_C;
return [...opening, ...steps, { tS: atS + profile.devTimeS, c: dropC }];
```

- [ ] **Step 4: Run it and every caller's tests**

Run: `corepack pnpm exec vitest run packages/core apps/desktop/src/renderer/src/screens/roast apps/desktop/src/renderer/src/screens/history apps/desktop/src/renderer/src/screens/profiles`
Expected: PASS. If a test outside `steps-curve.test.ts` fails because it expected a step plan's last point at the cap (none did when this plan was written: `roast-end.test.ts` checks the drop time, 60 + 245 + 105, which stays; the roast report tests use a curve profile), change that expectation from the cap to cap − 3 and say why in its comment ("a step plan ends at the drop, 3 °C under the cap").

- [ ] **Step 5: Check and commit**

Run: `corepack pnpm check` — expected: passes.

```sh
git add packages/core/src/auto/steps-curve.ts packages/core/src/auto/steps-curve.test.ts
git commit -m "feat(core): a step profile's planned curve ends at its drop, not its cap" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Task 2: Core reads a profile's targets

**Files:**

- Create: `packages/core/src/profiles/light-profiles.harness.ts`
- Create: `packages/core/src/profiles/profile-targets.ts`
- Test: `packages/core/src/profiles/profile-targets.test.ts`

**Interfaces:**

- Consumes: `plannedCurve(profile: AutoProfile): readonly CurvePoint[]` (`packages/core/src/auto/steps-curve.ts`, ending at the drop since Task 1), `monotoneAt(points: readonly CurvePoint[], tS: number): { c: number; slope: number } | undefined` (`packages/core/src/profiles/monotone-curve.ts`), `AutoProfile`, `CurvePoint`, `ProfilePhase`, `PROFILE_SCHEMA_VERSION` (`@roastpilot/shared`).
- Produces:
  - `interface ProfileTargets { chargeC: number; dryEnd: CurvePoint; firstCrack: CurvePoint; devTimeS: number; dropC: number }`
  - `profileTargets(profile: AutoProfile): ProfileTargets`
  - `turningPoint(profile: AutoProfile): CurvePoint`
  - `sameTargets(a: ProfileTargets, b: ProfileTargets): boolean`
  - `tenthC(c: number): number`
  - `LIGHT_CURVE: AutoProfile`, `LIGHT_STEPS: AutoProfile` (harness)

- [ ] **Step 1: Write the harness**

Create `packages/core/src/profiles/light-profiles.harness.ts`:

```ts
import { PROFILE_SCHEMA_VERSION, type AutoProfile, type ProfilePhase } from '@roastpilot/shared';

const SOAK: ProfilePhase = {
  name: 'Soak',
  heat: { mode: 'fixed', pct: 0 },
  fanPct: 30,
  next: { on: 'time', afterS: 60 },
};

const follow = (name: string, pct: number, fanPct: number, next: ProfilePhase['next']) => ({
  name,
  heat: { mode: 'follow' as const, pct },
  fanPct,
  next,
});

/** The Skywalker's Light · Curve as it ships (packages/drivers/src/skywalker-profiles.ts). */
export const LIGHT_CURVE: AutoProfile = {
  schemaVersion: PROFILE_SCHEMA_VERSION,
  id: 'light-curve',
  name: 'Light · Curve',
  needsCalibration: true,
  batchG: 356,
  chargeC: 180,
  dryEndC: 150,
  devTimeS: 105,
  capC: 200,
  curve: [
    { tS: 0, c: 180 },
    { tS: 75, c: 87 },
    { tS: 185, c: 110 },
    { tS: 305, c: 150 },
    { tS: 379, c: 165 },
    { tS: 477, c: 180 },
    { tS: 558, c: 190 },
    { tS: 663, c: 197 },
  ],
  phases: [
    SOAK,
    follow('Heat on', 90, 30, { on: 'bt', c: 150, backupS: 390 }),
    follow('Yellowing', 55, 50, { on: 'bt', c: 165, backupS: 480 }),
    follow('Maillard', 45, 65, { on: 'bt', c: 180, backupS: 660 }),
    follow('To first crack', 35, 80, { on: 'end' }),
  ],
};

const step = (
  name: string,
  [pct, endC, durationS, rorMin, rorMax]: [number, number, number, number, number],
  fanPct: number,
  next: ProfilePhase['next'],
): ProfilePhase => ({
  name,
  heat: { mode: 'target', pct, endC, durationS, rorMin, rorMax },
  fanPct,
  next,
});

/** The Skywalker's Light · Steps: Light · Curve's numbers, run by its steps. */
export const LIGHT_STEPS: AutoProfile = {
  ...LIGHT_CURVE,
  id: 'light-steps',
  name: 'Light · Steps',
  phases: [
    SOAK,
    step('Heat on', [90, 150, 260, 14, 18], 30, { on: 'bt', c: 150, backupS: 390 }),
    step('Yellowing', [55, 165, 74, 12, 14], 50, { on: 'bt', c: 165, backupS: 480 }),
    step('Maillard', [45, 180, 98, 8, 10], 65, { on: 'bt', c: 180, backupS: 660 }),
    step('To first crack', [35, 191, 94, 3, 7], 80, { on: 'end' }),
  ],
};
```

- [ ] **Step 2: Write the failing test**

Create `packages/core/src/profiles/profile-targets.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { LIGHT_CURVE, LIGHT_STEPS } from './light-profiles.harness';
import { profileTargets, sameTargets, turningPoint } from './profile-targets';

describe('profileTargets', () => {
  it('reads Light · Curve: its points at dry end and first crack, drop its last point', () => {
    expect(profileTargets(LIGHT_CURVE)).toEqual({
      chargeC: 180,
      dryEnd: { tS: 305, c: 150 },
      firstCrack: { tS: 558, c: 190 },
      devTimeS: 105,
      dropC: 197,
    });
  });

  it('reads Light · Steps off its planned curve, which ends at the drop, 3 °C under the cap', () => {
    // Soak 1:00 then Heat on 4:20 to 150 °C; first crack where To first crack ends, 9:46.
    expect(profileTargets(LIGHT_STEPS)).toEqual({
      chargeC: 180,
      dryEnd: { tS: 320, c: 150 },
      firstCrack: { tS: 586, c: 191 },
      devTimeS: 105,
      dropC: 197,
    });
  });

  it('reads first crack off the smooth curve when no point is there, to 0.1 °C', () => {
    expect(profileTargets({ ...LIGHT_CURVE, devTimeS: 100 }).firstCrack).toEqual({
      tS: 563,
      c: 190.4,
    });
  });

  it('reads dry end where the smooth curve first climbs to it, to the second', () => {
    expect(profileTargets({ ...LIGHT_CURVE, dryEndC: 155 }).dryEnd).toEqual({ tS: 327, c: 155 });
  });

  it('puts dry end halfway from the turning point to first crack when the curve never gets there', () => {
    expect(profileTargets({ ...LIGHT_CURVE, dryEndC: 199 }).dryEnd).toEqual({ tS: 317, c: 152.9 });
  });
});

describe('turningPoint', () => {
  it('is the lowest point of the planned curve, curve or steps', () => {
    expect(turningPoint(LIGHT_CURVE)).toEqual({ tS: 75, c: 87 });
    expect(turningPoint(LIGHT_STEPS)).toEqual({ tS: 75, c: 87 });
  });
});

describe('sameTargets', () => {
  it('compares every value', () => {
    const targets = profileTargets(LIGHT_CURVE);
    expect(sameTargets(targets, { ...targets })).toBe(true);
    expect(sameTargets(targets, { ...targets, firstCrack: { tS: 558, c: 190.1 } })).toBe(false);
  });
});
```

- [ ] **Step 3: Run it to see it fail**

Run: `corepack pnpm exec vitest run packages/core/src/profiles/profile-targets.test.ts`
Expected: FAIL, `Failed to resolve import "./profile-targets"`.

- [ ] **Step 4: Write the implementation**

Create `packages/core/src/profiles/profile-targets.ts`:

```ts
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
```

- [ ] **Step 5: Run it to see it pass**

Run: `corepack pnpm exec vitest run packages/core/src/profiles/profile-targets.test.ts`
Expected: PASS, 7 tests.

- [ ] **Step 6: Check and commit**

Run: `corepack pnpm check` — expected: passes.

```sh
git add packages/core/src/profiles/light-profiles.harness.ts packages/core/src/profiles/profile-targets.ts packages/core/src/profiles/profile-targets.test.ts
git commit -m "feat(core): read a profile's targets off its curve" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Task 3: Core moves a curve profile to new targets

**Files:**

- Create: `packages/core/src/profiles/with-targets.ts`
- Test: `packages/core/src/profiles/with-targets.test.ts`

**Interfaces:**

- Consumes: `ProfileTargets`, `profileTargets`, `sameTargets`, `tenthC`, `turningPoint` (Task 2); `MILESTONE_CAP_MARGIN_C`; `monotoneAt` (test only).
- Produces: `withTargets(profile: AutoProfile, targets: ProfileTargets): AutoProfile` (a curve profile; returns `profile` itself when `sameTargets(profileTargets(profile), targets)`).

- [ ] **Step 1: Write the failing test**

Create `packages/core/src/profiles/with-targets.test.ts`:

```ts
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
```

- [ ] **Step 2: Run it to see it fail**

Run: `corepack pnpm exec vitest run packages/core/src/profiles/with-targets.test.ts`
Expected: FAIL, `Failed to resolve import "./with-targets"`.

- [ ] **Step 3: Write the implementation**

Create `packages/core/src/profiles/with-targets.ts`:

```ts
import { MILESTONE_CAP_MARGIN_C, type AutoProfile, type CurvePoint } from '@roastpilot/shared';
import {
  profileTargets,
  sameTargets,
  tenthC,
  turningPoint,
  type ProfileTargets,
} from './profile-targets';

/** `curve` with a point at `at`, unless one is at that second already. */
function withPointAt(curve: readonly CurvePoint[], at: CurvePoint): CurvePoint[] {
  if (curve.some((point) => point.tS === at.tS)) return [...curve];
  return [...curve, at].sort((a, b) => a.tS - b.tS);
}

/**
 * Where `point`, between the targets `from` and `to`, goes when they move to `newFrom` and `newTo`:
 * the same share of the way in time, and in temperature when it lies between theirs. A point outside
 * their temperatures (the turning point, below both charge and dry end) moves up or down with them
 * instead, each end counting by how near in time it is.
 */
function stretched(
  point: CurvePoint,
  [from, to]: readonly [CurvePoint, CurvePoint],
  [newFrom, newTo]: readonly [CurvePoint, CurvePoint],
): CurvePoint {
  const share = (point.tS - from.tS) / (to.tS - from.tS);
  const low = Math.min(from.c, to.c);
  const high = Math.max(from.c, to.c);
  const c =
    high > low && point.c >= low && point.c <= high
      ? newFrom.c + ((point.c - from.c) / (to.c - from.c)) * (newTo.c - newFrom.c)
      : point.c + (1 - share) * (newFrom.c - from.c) + share * (newTo.c - to.c);
  return { tS: Math.round(newFrom.tS + share * (newTo.tS - newFrom.tS)), c: tenthC(c) };
}

/**
 * The curve with its target points (charge, dry end, first crack, drop) moved to `targets` and every
 * point between two of them stretched to keep its share of the way. A dry-end or first-crack point
 * the curve lacks is put in first, read off the curve. A hand-set point that rounds onto the second
 * of the point before it gives way.
 */
function reshaped(
  curve: readonly CurvePoint[],
  was: ProfileTargets,
  targets: ProfileTargets,
): CurvePoint[] {
  const points = withPointAt(withPointAt(curve, was.dryEnd), was.firstCrack);
  const anchors = [
    0,
    points.findIndex((point) => point.tS === was.dryEnd.tS),
    points.findIndex((point) => point.tS === was.firstCrack.tS),
    points.length - 1,
  ];
  const moved: CurvePoint[] = [
    { tS: 0, c: targets.chargeC },
    targets.dryEnd,
    targets.firstCrack,
    { tS: targets.firstCrack.tS + targets.devTimeS, c: targets.dropC },
  ];
  const out: CurvePoint[] = [];
  points.forEach((point, i) => {
    const anchor = anchors.indexOf(i);
    const target = moved[anchor];
    if (target) {
      // A hand-set point squeezed onto this target's second gives way to it.
      while (out.length > 1 && (out.at(-1)?.tS ?? 0) >= target.tS) out.pop();
      out.push(target);
      return;
    }
    const k = anchors.findIndex((a, j) => a < i && i < (anchors[j + 1] ?? -1));
    const [from, to] = [points[anchors[k] ?? 0], points[anchors[k + 1] ?? 0]];
    const [newFrom, newTo] = [moved[k], moved[k + 1]];
    if (!from || !to || !newFrom || !newTo) return;
    const next = stretched(point, [from, to], [newFrom, newTo]);
    if ((out.at(-1)?.tS ?? -1) < next.tS) out.push(next);
  });
  return out;
}

/**
 * A curve profile moved to new targets (docs/spec/roast-control.md, Targets lead the curve): its
 * target points where they say and the hand-set points stretched between them; `chargeC`,
 * `dryEndC` and `devTimeS` set, and the cap drop + 3 °C once drop changes (a cap set otherwise is
 * kept until then). Phases and fan steps are never touched; the same targets give the same profile.
 * A profile whose dry end comes at or after its first crack starts over from the targets.
 */
export function withTargets(profile: AutoProfile, targets: ProfileTargets): AutoProfile {
  const was = profileTargets(profile);
  if (sameTargets(was, targets)) return profile;
  const curve =
    was.dryEnd.tS < was.firstCrack.tS
      ? reshaped(profile.curve, was, targets)
      : [
          { tS: 0, c: targets.chargeC },
          turningPoint(profile),
          targets.dryEnd,
          targets.firstCrack,
          { tS: targets.firstCrack.tS + targets.devTimeS, c: targets.dropC },
        ];
  return {
    ...profile,
    chargeC: targets.chargeC,
    dryEndC: targets.dryEnd.c,
    devTimeS: targets.devTimeS,
    capC: targets.dropC === was.dropC ? profile.capC : targets.dropC + MILESTONE_CAP_MARGIN_C,
    curve,
  };
}
```

- [ ] **Step 4: Run it to see it pass**

Run: `corepack pnpm exec vitest run packages/core/src/profiles/with-targets.test.ts`
Expected: PASS, 11 tests.

- [ ] **Step 5: Check and commit**

Run: `corepack pnpm check` — expected: passes.

```sh
git add packages/core/src/profiles/with-targets.ts packages/core/src/profiles/with-targets.test.ts
git commit -m "feat(core): move a curve profile's points to new targets, stretching the rest" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Task 4: Core checks targets

**Files:**

- Create: `packages/core/src/profiles/check-targets.ts`
- Test: `packages/core/src/profiles/check-targets.test.ts`

**Interfaces:**

- Consumes: `ProfileTargets`, `profileTargets`, `turningPoint` (Task 2); `CAP_BELOW_MAX_C` (`packages/core/src/auto/phase-plan.ts`, already exported there); `PROFILE_LIMITS`, `MILESTONE_BACKUP_MARGIN_S`, `MILESTONE_CAP_MARGIN_C`, `tempInText`, `CurvePoint` (`@roastpilot/shared`).
- Produces:
  - `type TargetField = 'chargeC' | 'dryEndTime' | 'dryEndC' | 'firstCrackTime' | 'firstCrackC' | 'devTime' | 'dropC'`
  - `interface TargetIssue { field: TargetField; message: string }`
  - `interface TargetLimits { turningPoint: CurvePoint; maxDropC: number; roasterName?: string | undefined }`
  - `maxDropC(roasterMaxTempC: number | undefined): number`
  - `checkTargets(targets: ProfileTargets, limits: TargetLimits): TargetIssue[]`

- [ ] **Step 1: Write the failing test**

Create `packages/core/src/profiles/check-targets.test.ts`:

```ts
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
```

- [ ] **Step 2: Run it to see it fail**

Run: `corepack pnpm exec vitest run packages/core/src/profiles/check-targets.test.ts`
Expected: FAIL, `Failed to resolve import "./check-targets"`.

- [ ] **Step 3: Write the implementation**

Create `packages/core/src/profiles/check-targets.ts`:

```ts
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
```

- [ ] **Step 4: Run it to see it pass**

Run: `corepack pnpm exec vitest run packages/core/src/profiles/check-targets.test.ts`
Expected: PASS, 8 tests.

- [ ] **Step 5: Check and commit**

Run: `corepack pnpm check` — expected: passes.

```sh
git add packages/core/src/profiles/check-targets.ts packages/core/src/profiles/check-targets.test.ts
git commit -m "feat(core): check a profile's targets against each other and the roaster" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Task 5: The editor's draft holds the targets; Drop replaces BT cap

**Files:**

- Modify: `packages/core/src/index.ts` (after line 46, `export { timeAtC } ...`)
- Modify: `apps/desktop/src/renderer/src/screens/profiles/profile-draft.ts` (whole file)
- Modify: `apps/desktop/src/renderer/src/screens/profiles/draft-units.ts:29-34`
- Modify: `apps/desktop/src/renderer/src/screens/profiles/draft-edits.ts:12`
- Modify: `apps/desktop/src/renderer/src/screens/profiles/use-profile-draft.ts` (whole file)
- Modify: `apps/desktop/src/renderer/src/screens/profiles/TopValues.tsx:5-14`
- Modify: `apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx:17-35`
- Test: `apps/desktop/src/renderer/src/screens/profiles/profile-draft.test.ts`, `draft-units.test.ts`, `ProfilesScreen.test.tsx`

**Interfaces:**

- Consumes: `profileTargets`, `turningPoint`, `ProfileTargets` (Task 2), `checkTargets`, `maxDropC` (Task 4), `MILESTONE_CAP_MARGIN_C`, `activeRoaster(roasters: readonly Roaster[]): Roaster | undefined` (`stores/roasters-store.ts`), `useRoasters` (`stores/use-stores.ts`).
- Produces:
  - `ProfileDraft` gains `dryEndTime: string; firstCrackTime: string; firstCrackC: string; dropC: string; applied: ProfileTargets` and loses `capC`.
  - `interface DropLimit { maxDropC: number; roasterName: string | undefined }`
  - `fromDraft(draft: ProfileDraft, base: AutoProfile, limit?: DropLimit): Result<AutoProfile, DraftErrors>`
  - `ProfileDraftState` gains `limit: DropLimit`.

- [ ] **Step 1: Export the core functions the draft uses**

In `packages/core/src/index.ts`, after `export { timeAtC } from './profiles/curve-time';` add:

```ts
export { checkTargets, maxDropC } from './profiles/check-targets';
export { profileTargets, turningPoint, type ProfileTargets } from './profiles/profile-targets';
```

- [ ] **Step 2: Write the failing draft tests**

In `apps/desktop/src/renderer/src/screens/profiles/profile-draft.test.ts` make these replacements.

Replace:

```ts
it('reads a typed °F back to °C, and shows it as typed again', () => {
  const typed = { ...inF(), capC: '428', chargeC: '400' };
  const result = fromDraft(typed, STEPS);
  if (!result.ok) throw new Error('expected a profile');
  expect(result.value).toMatchObject({ capC: 220, chargeC: 204.4 });
  expect(toDraft(result.value, 'f')).toMatchObject({ capC: '428', chargeC: '400' });
});
```

with:

```ts
it('reads a typed °F back to °C, and shows it as typed again', () => {
  // Drop 419 °F is 215 °C, so the cap is 218 °C.
  const typed = { ...inF(), dropC: '419', chargeC: '400' };
  const result = fromDraft(typed, STEPS);
  if (!result.ok) throw new Error('expected a profile');
  expect(result.value).toMatchObject({ capC: 218, chargeC: 204.4 });
  expect(toDraft(result.value, 'f')).toMatchObject({ dropC: '419', chargeC: '400' });
});
```

Replace `expect(errorsOf({ ...inF(), capC: '460' })).toMatchObject({ capC: 'At most 455 °F' });` with:

```ts
expect(errorsOf({ ...inF(), dropC: '460' })).toMatchObject({ dropC: 'At most 450 °F' });
```

Replace `expect(errorsOf({ ...steps(), capC: '2x' })).toMatchObject({ capC: 'Enter a number' });` with:

```ts
expect(errorsOf({ ...steps(), dropC: '2x' })).toMatchObject({ dropC: 'Enter a number' });
```

Replace `expect(errorsOf({ ...steps(), capC: '300' })).toHaveProperty('capC');` with:

```ts
expect(errorsOf({ ...steps(), dropC: '300' })).toHaveProperty('dropC');
```

Insert before `it('charge temp is also where the curve starts', () => {`:

```ts
it('reads a curve profile’s dry end and first crack off its curve, and its drop', () => {
  expect(toDraft(CURVE, 'c')).toMatchObject({
    dryEndTime: '5:05',
    dryEndC: '150',
    firstCrackTime: '8:30',
    firstCrackC: '183.3',
    dropC: '197',
  });
});

it('gives a step profile’s drop as 3 °C under its cap, and no times', () => {
  expect(steps()).toMatchObject({
    dryEndTime: '',
    firstCrackTime: '',
    firstCrackC: '',
    dropC: '197',
  });
});

it('sets the cap 3 °C above a new drop, and keeps a cap set apart while the drop stays', () => {
  const result = fromDraft({ ...steps(), dropC: '202' }, STEPS);
  expect(result.ok && result.value.capC).toBe(205);
  const apart = { ...STEPS, capC: 204 };
  expect(fromDraft(toDraft(apart, 'c'), apart)).toEqual({ ok: true, value: apart });
});
```

Insert before `it('refuses an upside-down RoR range', () => {`:

```ts
it('says a target out of order on its cell', () => {
  expect(errorsOf({ ...toDraft(CURVE, 'c'), firstCrackTime: '4:00' }, CURVE)).toEqual({
    firstCrackTime: 'After dry end (5:05)',
  });
});

it('says the roaster’s limit on the drop', () => {
  const skywalker = { maxDropC: 212, roasterName: 'Skywalker' };
  const result = fromDraft({ ...steps(), dropC: '215' }, STEPS, skywalker);
  expect(result).toEqual({ ok: false, error: { dropC: 'At most 212 °C on Skywalker' } });
});

it('says nothing about first crack on a step profile, whose first crack is its steps’', () => {
  expect(Object.keys(errorsOf({ ...steps(), dryEndC: '195' }))).not.toContain('firstCrackC');
});
```

In `apps/desktop/src/renderer/src/screens/profiles/draft-units.test.ts`: change the import to `import { CURVE, STEPS } from '../../test/profiles';`; replace

```ts
const draft = { ...toDraft(STEPS, 'c'), chargeC: '200', capC: '' };
const inF = draftInUnit(draft, 'f');
expect(inF).toMatchObject({ unit: 'f', chargeC: '392', capC: '' });
```

with

```ts
const draft = { ...toDraft(STEPS, 'c'), chargeC: '200', dropC: '' };
const inF = draftInUnit(draft, 'f');
expect(inF).toMatchObject({ unit: 'f', chargeC: '392', dropC: '' });
```

replace

```ts
const inF = { ...toDraft(profile, 'f'), capC: '400' };
const inC = draftInUnit(inF, 'c');
expect(inC).toMatchObject({ unit: 'c', dryEndC: '152', capC: '204.4' });
```

with

```ts
const inF = { ...toDraft(profile, 'f'), dropC: '400' };
const inC = draftInUnit(inF, 'c');
expect(inC).toMatchObject({ unit: 'c', dryEndC: '152', dropC: '204.4' });
```

and insert before `it('goes °C → °F → °C without a drift', () => {`:

```ts
it('turns a curve profile’s first crack too', () => {
  // First crack 183.3 °C is 361.94 °F.
  expect(draftInUnit(toDraft(CURVE, 'c'), 'f')).toMatchObject({ firstCrackC: '362' });
});
```

- [ ] **Step 3: Run them to see them fail**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles/profile-draft.test.ts apps/desktop/src/renderer/src/screens/profiles/draft-units.test.ts`
Expected: FAIL, e.g. `expected { …, capC: '200', … } to match object { dryEndTime: '5:05', … }` and `toHaveProperty('dropC')` failures.

- [ ] **Step 4: Rewrite `profile-draft.ts`**

Replace the whole of `apps/desktop/src/renderer/src/screens/profiles/profile-draft.ts` with:

```ts
import {
  checkTargets,
  maxDropC,
  profileTargets,
  soakLengthS,
  turningPoint,
  type ProfileTargets,
} from '@roastpilot/core';
import {
  AutoProfileSchema,
  diffPlain,
  err,
  MILESTONE_CAP_MARGIN_C,
  ok,
  sayInUnit,
  tempPlain,
  type AutoProfile,
  type ProfilePhase,
  type Result,
  type TemperatureUnit,
} from '@roastpilot/shared';
import { formatClock } from '@roastpilot/ui';
import type { Reader } from '../../lib/draft-reader';
import { unitReader, type ExactValues, type UnitReader } from '../../lib/unit-reader';

/**
 * One editable step, as typed. The soak is kept apart: its length and fan are yours to change.
 * `endC` is in the draft's unit; `rorMin` and `rorMax` are rates in it (°F/min in °F).
 */
export interface StepDraft {
  name: string;
  endC: string;
  time: string;
  rorMin: string;
  rorMax: string;
  heat: string;
  fan: string;
  backup: string;
}

export interface PointDraft {
  time: string;
  c: string;
}

/**
 * A profile as the editor holds it: text as typed, checked on the way out. Temperatures are
 * typed in `unit` and kept in °C (docs/spec/ui.md, Units).
 */
export interface ProfileDraft {
  /** What the temperature cells are typed in. */
  unit: TemperatureUnit;
  /** The profile's own °C values, so an untouched cell reads back exactly. */
  exact: ExactValues;
  name: string;
  batchG: string;
  chargeC: string;
  /** A curve profile's dry end and first crack, as times and temperatures; '' on a step profile. */
  dryEndTime: string;
  dryEndC: string;
  firstCrackTime: string;
  firstCrackC: string;
  devTime: string;
  /** The planned drop's temperature; the BT cap is 3 °C above it. */
  dropC: string;
  /** The targets the curve points were last shaped to (target-draft.ts). */
  applied: ProfileTargets;
  /** The soak's length in seconds; null for none, the first step starting at charge. */
  soakS: number | null;
  /** Kept while the soak is off, so it comes back with the same fan. */
  soakFan: string;
  steps: StepDraft[];
  /** The curve after its first point, which is always charge temp at 0:00. */
  points: PointDraft[];
}

/** A step's name, or its place when it has none yet. */
export const stepName = (step: StepDraft, index: number): string =>
  step.name || `Step ${String(index + 1)}`;

/** Which cell a message belongs to, e.g. `dropC` or `steps.1.endC`. */
export type DraftErrors = Readonly<Record<string, string>>;

/** The hottest drop the profile may plan, and the roaster that sets it, for the Drop cell's line. */
export interface DropLimit {
  maxDropC: number;
  roasterName: string | undefined;
}

/** Before main has listed the roasters: the profile limit alone. */
const NO_ROASTER: DropLimit = { maxDropC: maxDropC(undefined), roasterName: undefined };

/** The targets a step profile has cells for; its first crack and times are its steps'. */
const STEP_TARGET_CELLS: ReadonlySet<string> = new Set(['chargeC', 'dryEndC', 'devTime', 'dropC']);

export const isStepProfile = (profile: AutoProfile): boolean =>
  profile.phases.some((phase) => phase.heat.mode === 'target');

function toStep(phase: ProfilePhase, unit: TemperatureUnit): StepDraft {
  const { heat, next } = phase;
  const target = heat.mode === 'target' ? heat : undefined;
  const bt = next.on === 'bt' ? next : undefined;
  const endC = target?.endC ?? bt?.c;
  return {
    name: phase.name,
    endC: endC === undefined ? '' : tempPlain(endC, unit),
    time: target ? formatClock(target.durationS) : '',
    // Rates: × 1.8 in °F, never + 32.
    rorMin: target ? diffPlain(target.rorMin, unit) : '',
    rorMax: target ? diffPlain(target.rorMax, unit) : '',
    heat: 'pct' in heat ? String(heat.pct) : '',
    fan: String(phase.fanPct),
    backup: bt ? formatClock(bt.backupS) : '',
  };
}

/** The fan a soak comes back with when the profile never had one (the built-ins' 30 %). */
const DEFAULT_SOAK_FAN = '30';

/** The profile's opening soak, which ends on time; undefined when it starts without one. */
const soakOf = (profile: AutoProfile): ProfilePhase | undefined =>
  soakLengthS(profile) > 0 ? profile.phases[0] : undefined;

/** Every °C value a profile holds or reads as a target, and its RoR ranges (rates). */
function exactValues(
  { chargeC, dryEndC, capC, curve, phases }: AutoProfile,
  targets: ProfileTargets,
): ExactValues {
  const temps = [chargeC, dryEndC, capC, ...curve.map((p) => p.c)];
  const rates: number[] = [];
  for (const { heat, next } of phases) {
    if (heat.mode === 'target') {
      temps.push(heat.endC);
      rates.push(heat.rorMin, heat.rorMax);
    }
    if (next.on === 'bt') temps.push(next.c);
  }
  temps.push(targets.dryEnd.c, targets.firstCrack.c, targets.dropC);
  return { temps, rates };
}

export function toDraft(profile: AutoProfile, unit: TemperatureUnit): ProfileDraft {
  const soak = soakOf(profile);
  const steps = soak ? profile.phases.slice(1) : profile.phases;
  const targets = profileTargets(profile);
  const curve = !isStepProfile(profile);
  return {
    unit,
    exact: exactValues(profile, targets),
    name: profile.name,
    batchG: String(profile.batchG),
    chargeC: tempPlain(profile.chargeC, unit),
    dryEndTime: curve ? formatClock(targets.dryEnd.tS) : '',
    dryEndC: tempPlain(profile.dryEndC, unit),
    firstCrackTime: curve ? formatClock(targets.firstCrack.tS) : '',
    firstCrackC: curve ? tempPlain(targets.firstCrack.c, unit) : '',
    devTime: formatClock(profile.devTimeS),
    dropC: tempPlain(targets.dropC, unit),
    applied: targets,
    soakS: soak ? soakLengthS(profile) : null,
    soakFan: soak ? String(soak.fanPct) : DEFAULT_SOAK_FAN,
    steps: steps.map((phase) => toStep(phase, unit)),
    points: profile.curve
      .slice(1)
      .map((p) => ({ time: formatClock(p.tS), c: tempPlain(p.c, unit) })),
  };
}

function toPhase(step: StepDraft, i: number, last: boolean, steps: boolean, read: UnitReader) {
  const key = (cell: string) => `steps.${String(i)}.${cell}`;
  const pct = read.number(key('heat'), step.heat);
  const needsEnd = steps || !last;
  const endC = needsEnd ? read.temp(key('endC'), step.endC) : 0;
  const heat = steps
    ? {
        mode: 'target' as const,
        pct,
        endC,
        durationS: read.clock(key('time'), step.time),
        rorMin: read.rate(key('rorMin'), step.rorMin),
        rorMax: read.rate(key('rorMax'), step.rorMax),
      }
    : { mode: 'follow' as const, pct };
  const next = last
    ? { on: 'end' as const }
    : { on: 'bt' as const, c: endC, backupS: read.clock(key('backup'), step.backup) };
  return {
    name: read.text(key('name'), step.name),
    heat,
    fanPct: read.number(key('fan'), step.fan),
    next,
  };
}

/** The cell a schema issue belongs to, by its path in the profile. */
function cellOf(path: readonly PropertyKey[], soaks: boolean): string {
  const [head, index, part, leaf] = path;
  if (head === 'phases' && typeof index === 'number') {
    if (soaks && index === 0) return 'soakFan';
    const step = `steps.${String(soaks ? index - 1 : index)}`;
    if (part === 'name') return `${step}.name`;
    if (part === 'fanPct') return `${step}.fan`;
    if (part === 'next') return `${step}.${leaf === 'backupS' ? 'backup' : 'endC'}`;
    if (leaf === 'pct') return `${step}.heat`;
    if (leaf === 'durationS') return `${step}.time`;
    if (leaf === 'rorMin' || leaf === 'rorMax' || leaf === 'endC') return `${step}.${leaf}`;
    return `${step}.heat`;
  }
  if (head === 'curve' && typeof index === 'number') {
    return `points.${String(index - 1)}.${part === 'tS' ? 'time' : 'c'}`;
  }
  if (head === 'devTimeS') return 'devTime';
  // The cap follows the drop, so the drop's cell says what is wrong with it.
  if (head === 'capC') return 'dropC';
  return typeof head === 'string' ? head : 'name';
}

/** The draft's soak: the base's own, at the length and fan chosen; a fixed 0 % one if it had none. */
function soakPhase(draft: ProfileDraft, base: AutoProfile, read: Reader): ProfilePhase | undefined {
  if (draft.soakS === null) return undefined;
  const kept = soakOf(base);
  return {
    name: kept?.name ?? 'Soak',
    heat: kept?.heat ?? { mode: 'fixed', pct: 0 },
    fanPct: read.number('soakFan', draft.soakFan),
    next: { on: 'time', afterS: draft.soakS },
  };
}

/**
 * The targets a draft's cells say, to check: a curve profile's as typed; a step profile's read off
 * its steps, with the drop as typed.
 */
function draftTargets(
  draft: ProfileDraft,
  candidate: AutoProfile,
  read: UnitReader,
  dropC: number,
): ProfileTargets {
  if (isStepProfile(candidate)) return { ...profileTargets(candidate), dropC };
  return {
    chargeC: candidate.chargeC,
    dryEnd: { tS: read.clock('dryEndTime', draft.dryEndTime), c: candidate.dryEndC },
    firstCrack: {
      tS: read.clock('firstCrackTime', draft.firstCrackTime),
      c: read.temp('firstCrackC', draft.firstCrackC),
    },
    devTimeS: candidate.devTimeS,
    dropC,
  };
}

/** The targets' problems by cell, in the draft's unit; a step profile only has some of the cells. */
function targetErrors(
  targets: ProfileTargets,
  candidate: AutoProfile,
  limit: DropLimit,
  unit: TemperatureUnit,
): Record<string, string> {
  const steps = isStepProfile(candidate);
  const errors: Record<string, string> = {};
  for (const { field, message } of checkTargets(targets, {
    turningPoint: turningPoint(candidate),
    ...limit,
  })) {
    if (!steps || STEP_TARGET_CELLS.has(field)) errors[field] ??= sayInUnit(message, unit);
  }
  return errors;
}

/**
 * The profile a draft makes, or a message per cell in the draft's unit. `base` keeps what the
 * draft doesn't hold; `limit` is the hottest drop the active roaster allows. The cap is drop + 3 °C,
 * or the saved cap while the drop is the saved one.
 */
export function fromDraft(
  draft: ProfileDraft,
  base: AutoProfile,
  limit: DropLimit = NO_ROASTER,
): Result<AutoProfile, DraftErrors> {
  const read = unitReader(draft.unit, draft.exact);
  const steps = isStepProfile(base);
  const chargeC = read.temp('chargeC', draft.chargeC);
  const dropC = read.temp('dropC', draft.dropC);
  const soak = soakPhase(draft, base, read);
  const phases = draft.steps.map((step, i) =>
    toPhase(step, i, i === draft.steps.length - 1, steps, read),
  );
  const firstNext = phases[0]?.next;
  if (draft.soakS !== null && firstNext?.on === 'bt' && firstNext.backupS <= draft.soakS) {
    read.errors['steps.0.backup'] ??= 'Must be after the soak';
  }
  const points = draft.points.map((point, i) => ({
    tS: read.clock(`points.${String(i)}.time`, point.time),
    c: read.temp(`points.${String(i)}.c`, point.c),
  }));
  const candidate: AutoProfile = {
    ...base,
    name: read.text('name', draft.name),
    batchG: read.number('batchG', draft.batchG),
    chargeC,
    dryEndC: read.temp('dryEndC', draft.dryEndC),
    devTimeS: read.clock('devTime', draft.devTime),
    capC: dropC === profileTargets(base).dropC ? base.capC : dropC + MILESTONE_CAP_MARGIN_C,
    curve: [{ tS: 0, c: chargeC }, ...points],
    phases: soak ? [soak, ...phases] : phases,
  };
  const targets = draftTargets(draft, candidate, read, dropC);
  if (Object.keys(read.errors).length > 0) return err(read.errors);
  const problems = targetErrors(targets, candidate, limit, draft.unit);
  if (Object.keys(problems).length > 0) return err(problems);
  const parsed = AutoProfileSchema.safeParse(candidate);
  if (parsed.success) return ok(parsed.data);
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    errors[cellOf(issue.path, soak !== undefined)] ??= sayInUnit(issue.message, draft.unit);
  }
  return err(errors);
}
```

- [ ] **Step 5: Convert the new temperature cells, and fall back to drop for a new step**

In `apps/desktop/src/renderer/src/screens/profiles/draft-units.ts`, in `draftInUnit`, replace

```ts
    dryEndC: temp(draft.dryEndC),
    capC: temp(draft.capC),
```

with

```ts
    dryEndC: temp(draft.dryEndC),
    firstCrackC: temp(draft.firstCrackC),
    dropC: temp(draft.dropC),
```

In `apps/desktop/src/renderer/src/screens/profiles/draft-edits.ts` line 12, replace `const toC = Number(last.endC || draft.capC);` with `const toC = Number(last.endC || draft.dropC);`.

- [ ] **Step 6: Give the draft the active roaster's limit; edited-ness ignores `exact`**

Replace the whole of `apps/desktop/src/renderer/src/screens/profiles/use-profile-draft.ts` with:

```ts
import { maxDropC } from '@roastpilot/core';
import type { AutoProfile, ProfileEntry } from '@roastpilot/shared';
import { useMemo } from 'react';
import { useDeps } from '../../app/app-context';
import { useTemperatureUnit } from '../../features/use-temperature-unit';
import { activeRoaster } from '../../stores/roasters-store';
import { useAuto, useRoasters } from '../../stores/use-stores';
import { draftInUnit } from './draft-units';
import {
  fromDraft,
  toDraft,
  type DraftErrors,
  type DropLimit,
  type ProfileDraft,
} from './profile-draft';

export interface ProfileDraftState {
  draft: ProfileDraft;
  /** Differs from what is saved. */
  edited: boolean;
  errors: DraftErrors;
  /** The profile the draft makes; undefined while it has problems. */
  valid: AutoProfile | undefined;
  /** The hottest drop the active roaster allows, for the Drop cell and the targets' checks. */
  limit: DropLimit;
  change: (next: ProfileDraft) => void;
  discard: () => void;
}

/** Two drafts that say the same; which exact °C values each can read back doesn't count. */
const sameDraft = (a: ProfileDraft, b: ProfileDraft) =>
  JSON.stringify({ ...a, exact: null }) === JSON.stringify({ ...b, exact: null });

/** A profile's draft, kept in the store so it survives moving between screens and profiles. */
export function useProfileDraft({ profile }: ProfileEntry): ProfileDraftState {
  const { stores } = useDeps();
  const unit = useTemperatureUnit();
  const keptAsTyped = useAuto((s) => s.drafts[profile.id]);
  // A draft kept from before the unit changed reads in the unit now shown.
  const kept = useMemo(
    () => (keptAsTyped ? draftInUnit(keptAsTyped, unit) : undefined),
    [keptAsTyped, unit],
  );
  const saved = useMemo(() => toDraft(profile, unit), [profile, unit]);
  const draft = kept ?? saved;
  const roaster = activeRoaster(useRoasters((s) => s.roasters));
  const maxTempC = roaster?.maxTempC;
  const roasterName = roaster?.name;
  const limit = useMemo(
    () => ({ maxDropC: maxDropC(maxTempC), roasterName }),
    [maxTempC, roasterName],
  );
  const checked = useMemo(() => fromDraft(draft, profile, limit), [draft, profile, limit]);
  const forget = () => {
    stores.auto.setState((s) => {
      const entries = Object.entries(s.drafts).filter(([id]) => id !== profile.id);
      return { drafts: Object.fromEntries(entries) };
    });
  };
  return {
    draft,
    edited: !sameDraft(draft, saved),
    errors: checked.ok ? {} : checked.error,
    valid: checked.ok ? checked.value : undefined,
    limit,
    change: (next) => {
      // An edit undone by hand is no edit: the list's Edited badge reads the kept drafts.
      if (sameDraft(next, saved)) {
        forget();
        return;
      }
      stores.auto.setState((s) => ({ drafts: { ...s.drafts, [profile.id]: next } }));
    },
    discard: forget,
  };
}
```

- [ ] **Step 7: Show Drop instead of BT cap in the card (Task 6 replaces this card)**

In `apps/desktop/src/renderer/src/screens/profiles/TopValues.tsx` replace lines 5–14:

```ts
type TopKey = 'chargeC' | 'dryEndC' | 'devTime' | 'dropC' | 'batchG';

/** `temp`: the draft's temperature unit. `hint`: one line under the field while it has no error. */
const TOP_VALUES: readonly { key: TopKey; label: string; unit?: string; hint?: string }[] = [
  { key: 'chargeC', label: 'Charge temp', unit: 'temp' },
  { key: 'dryEndC', label: 'Dry end', unit: 'temp' },
  { key: 'devTime', label: 'Development' },
  // The BT cap is drop + 3 °C.
  { key: 'dropC', label: 'Drop', unit: 'temp' },
  // The batch it was tuned for: a different batch on the Roast screen runs off its plan.
  { key: 'batchG', label: 'Tuned for', unit: 'g', hint: 'Batch size' },
];
```

and change the function's doc comment to `/** The profile's top values in one row: charge, dry end, development, drop, tuned-for batch. */`.

In `apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx` replace lines 17–35 (`targetsSummary` and `TARGET_KEYS`) with:

```ts
/** "180 °C charge · 150 °C dry end · 1:45 development · 197 °C drop · 150 g". */
function targetsSummary(draft: ProfileDraft): string {
  const t = ` ${tempSymbol(draft.unit)}`;
  return [
    draft.chargeC.trim() && `${draft.chargeC.trim()}${t} charge`,
    draft.dryEndC.trim() && `${draft.dryEndC.trim()}${t} dry end`,
    draft.devTime.trim() && `${draft.devTime.trim()} development`,
    draft.dropC.trim() && `${draft.dropC.trim()}${t} drop`,
    draft.batchG.trim() && `${draft.batchG.trim()} g`,
  ]
    .filter(Boolean)
    .join(' · ');
}

const hasError = (errors: DraftErrors, keys: (key: string) => boolean): boolean =>
  Object.keys(errors).some(keys);

const TARGET_KEYS = new Set([
  'chargeC',
  'dryEndTime',
  'dryEndC',
  'firstCrackTime',
  'firstCrackC',
  'devTime',
  'dropC',
  'batchG',
]);
```

- [ ] **Step 8: Move the Profiles screen tests from BT cap to Drop**

In `apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx` (every test profile here is a step profile with drop 197 °C, cap 200 °C):

Run (rewrites the common forms; Perl's `-pi` works on macOS and Linux):

```sh
perl -pi -e "s/edit\('BT cap', '205'\)/edit('Drop', '202')/g; s/\{ name: 'BT cap' \}\)\)\.toHaveValue\('205'\)/{ name: 'Drop' })).toHaveValue('202')/g; s/getByLabelText\('BT cap'\)\)\.toHaveTextContent\('200 °C'\)/getByLabelText('Drop')).toHaveTextContent('197 °C')/g; s/queryByRole\('textbox', \{ name: 'BT cap' \}\)/queryByRole('textbox', { name: 'Drop' })/g" apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx
```

Then edit the four tests that differ by hand. In `holds Save back and says why while a cell has a problem`:

```ts
await edit('Drop', '297');
expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
expect(screen.getByRole('textbox', { name: 'Drop' })).toBeInvalid();
expect(screen.getByText('At most 232 °C')).toBeInTheDocument();
```

In `shows °F and saves what you type in °C, which shows as typed again`:

```ts
// Drop 197 °C is 387 °F.
expect(screen.getByLabelText('Drop')).toHaveTextContent('387 °F');
```

In `says a limit in °F`:

```ts
await edit('Drop', '460');
expect(screen.getByText('At most 450 °F')).toBeInTheDocument();
```

In `turns an unsaved °C edit into °F when the unit changes`, the last two lines read:

```ts
expect(screen.getByRole('textbox', { name: 'Drop' })).toHaveValue('396');
expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
```

Check nothing is left: `grep -n "BT cap" apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx` prints nothing. The assertions `toBe(205)` and `objectContaining({ capC: 205 })` stay: drop 202 °C gives cap 205 °C.

- [ ] **Step 9: Run the tests to see them pass**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles`
Expected: PASS (all files in the folder).

- [ ] **Step 10: Check and commit**

Run: `corepack pnpm check` — expected: passes.

```sh
git add packages/core/src/index.ts apps/desktop/src/renderer/src/screens/profiles/profile-draft.ts apps/desktop/src/renderer/src/screens/profiles/profile-draft.test.ts apps/desktop/src/renderer/src/screens/profiles/draft-units.ts apps/desktop/src/renderer/src/screens/profiles/draft-units.test.ts apps/desktop/src/renderer/src/screens/profiles/draft-edits.ts apps/desktop/src/renderer/src/screens/profiles/use-profile-draft.ts apps/desktop/src/renderer/src/screens/profiles/TopValues.tsx apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx
git commit -m "feat(profiles): drop replaces the bt cap field, and the draft checks its targets" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Task 6: The Targets card leads the curve; dry end is one value with its step

**Files:**

- Modify: `packages/core/src/index.ts` (the line added in Task 5 for `profile-targets`)
- Create: `apps/desktop/src/renderer/src/screens/profiles/target-draft.ts`
- Test: `apps/desktop/src/renderer/src/screens/profiles/target-draft.test.ts`
- Create: `apps/desktop/src/renderer/src/screens/profiles/TargetFields.tsx`
- Delete: `apps/desktop/src/renderer/src/screens/profiles/TopValues.tsx`
- Modify: `apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx` (whole file)
- Test: `apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx`

**Interfaces:**

- Consumes: `withTargets` (Task 3), `sameTargets`, `profileTargets`, `turningPoint`, `ProfileTargets` (Task 2), `checkTargets` (Task 4), `ProfileDraft`, `DropLimit`, `isStepProfile`, `fromDraft`, `toDraft` (Task 5), `plannedDropS(profile: AutoProfile): number | undefined` (core), `unitReader` (`lib/unit-reader.ts`), `ReadValue`, `NumberField`, `formatClock` (`@roastpilot/ui`).
- Produces (`linkDryEnd` serves both profile kinds):
  - `settleTargets(draft: ProfileDraft, base: AutoProfile, limit: DropLimit): ProfileDraft`
  - `linkDryEnd(before: ProfileDraft, after: ProfileDraft): ProfileDraft`
  - `targetPointIndexes(draft: ProfileDraft): ReadonlySet<number>`
  - `targetsSummary(draft: ProfileDraft, totalS: number | undefined): string`
  - `TargetFields(props: { draft: ProfileDraft; errors: DraftErrors; steps: boolean; totalS: number | undefined; readOnly: boolean; onChange: (part: Partial<ProfileDraft>) => void })`

- [ ] **Step 1: Export the rest of core**

In `packages/core/src/index.ts`, replace the line `export { profileTargets, turningPoint, type ProfileTargets } from './profiles/profile-targets';` with:

```ts
export {
  profileTargets,
  sameTargets,
  turningPoint,
  type ProfileTargets,
} from './profiles/profile-targets';
export { withTargets } from './profiles/with-targets';
```

- [ ] **Step 2: Write the failing draft-level test**

Create `apps/desktop/src/renderer/src/screens/profiles/target-draft.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { CURVE, STEPS } from '../../test/profiles';
import { movePoint } from './draft-edits';
import { fromDraft, toDraft, type DropLimit, type ProfileDraft } from './profile-draft';
import { linkDryEnd, settleTargets, targetPointIndexes, targetsSummary } from './target-draft';

const NO_ROASTER: DropLimit = { maxDropC: 232, roasterName: undefined };
/** Light · Curve's points and development on the fixture's phases (Heat on ends at 150 °C). */
const LIGHT = {
  ...CURVE,
  devTimeS: 105,
  curve: [
    { tS: 0, c: 180 },
    { tS: 75, c: 87 },
    { tS: 185, c: 110 },
    { tS: 305, c: 150 },
    { tS: 379, c: 165 },
    { tS: 477, c: 180 },
    { tS: 558, c: 190 },
    { tS: 663, c: 197 },
  ],
};
const curve = () => toDraft(CURVE, 'c');
const settle = (draft: ProfileDraft) => settleTargets(draft, CURVE, NO_ROASTER);

describe('settleTargets', () => {
  it('moves the points to a new development: first crack gets a point, drop moves', () => {
    const settled = settle({ ...curve(), devTime: '1:00' });
    expect(settled.points).toEqual([
      { time: '1:04', c: '92' },
      { time: '5:05', c: '150' },
      { time: '8:30', c: '183.3' },
      { time: '9:30', c: '197' },
    ]);
    expect(settled.applied.devTimeS).toBe(60);
    expect(fromDraft(settled, CURVE)).toEqual({
      ok: true,
      value: {
        ...CURVE,
        devTimeS: 60,
        curve: [
          { tS: 0, c: 180 },
          { tS: 64, c: 92 },
          { tS: 305, c: 150 },
          { tS: 510, c: 183.3 },
          { tS: 570, c: 197 },
        ],
      },
    });
  });

  it('moves the points to a new first crack, keeping development', () => {
    const settled = settle({ ...curve(), firstCrackTime: '6:40' });
    expect(settled.points.slice(-2)).toEqual([
      { time: '6:40', c: '183.3' },
      { time: '8:10', c: '197' },
    ]);
  });

  it('waits while a target is half typed', () => {
    const halfTyped = { ...curve(), devTime: '1:' };
    expect(settle(halfTyped)).toBe(halfTyped);
  });

  it('waits while the targets have a problem, which the cell then says', () => {
    const early = { ...curve(), firstCrackTime: '4:00' };
    expect(settle(early)).toBe(early);
    expect(fromDraft(early, CURVE)).toEqual({
      ok: false,
      error: { firstCrackTime: 'After dry end (5:05)' },
    });
  });

  it('reads the targets off the curve again when a hand-set point moves', () => {
    const draft = curve();
    const moved = settle(movePoint(draft, CURVE, 0, { t: 90, v: 90 }));
    expect(moved.firstCrackC).toBe('183.5');
    expect(moved.applied.firstCrack).toEqual({ tS: 510, c: 183.5 });
    expect(moved.points[0]).toEqual({ time: '1:30', c: '90' });
  });

  it('leaves a step profile’s draft alone', () => {
    const draft = { ...toDraft(STEPS, 'c'), devTime: '1:00' };
    expect(settleTargets(draft, STEPS, NO_ROASTER)).toBe(draft);
  });
});

describe('linkDryEnd', () => {
  const steps = () => toDraft(STEPS, 'c');

  it('sets the step that ends at dry end with it', () => {
    const before = steps();
    expect(linkDryEnd(before, { ...before, dryEndC: '155' }).steps[0]?.endC).toBe('155');
  });

  it('sets dry end with the step that ends there', () => {
    const before = steps();
    const after = {
      ...before,
      steps: before.steps.map((s, i) => (i === 0 ? { ...s, endC: '148' } : s)),
    };
    expect(linkDryEnd(before, after).dryEndC).toBe('148');
  });

  it('stays linked through a cleared cell, as typing over it does', () => {
    const cleared = linkDryEnd(steps(), { ...steps(), dryEndC: '' });
    expect(cleared.steps[0]?.endC).toBe('');
    expect(linkDryEnd(cleared, { ...cleared, dryEndC: '1' }).steps[0]?.endC).toBe('1');
  });

  it('links a curve profile’s dry end to its step too, and the curve follows', () => {
    const before = toDraft(LIGHT, 'c');
    const linked = linkDryEnd(before, { ...before, dryEndC: '155' });
    const settled = settleTargets(linked, LIGHT, NO_ROASTER);
    expect(settled.steps[0]).toMatchObject({ name: 'Heat on', endC: '155' });
    expect(settled.points).toEqual([
      { time: '1:15', c: '88.2' },
      { time: '3:05', c: '113' },
      { time: '5:05', c: '155' },
      { time: '6:19', c: '168.1' },
      { time: '7:57', c: '181.3' },
      { time: '9:18', c: '190' },
      { time: '11:03', c: '197' },
    ]);
  });

  it('sets a curve profile’s dry end from its step, and the curve follows', () => {
    const before = toDraft(LIGHT, 'c');
    const after = {
      ...before,
      steps: before.steps.map((s, i) => (i === 0 ? { ...s, endC: '148' } : s)),
    };
    const settled = settleTargets(linkDryEnd(before, after), LIGHT, NO_ROASTER);
    expect(settled.dryEndC).toBe('148');
    expect(settled.points[2]).toEqual({ time: '5:05', c: '148' });
  });

  it('links nothing when no step ends at dry end', () => {
    const before = toDraft({ ...STEPS, dryEndC: 152 }, 'c');
    const after = { ...before, dryEndC: '155' };
    expect(linkDryEnd(before, after)).toBe(after);
  });

  it('links nothing when the steps were moved', () => {
    const before = steps();
    const moved = { ...before, steps: [...before.steps].reverse() };
    expect(linkDryEnd(before, moved)).toBe(moved);
  });
});

describe('targetPointIndexes', () => {
  it('is the points at dry end and first crack, and drop', () => {
    expect([...targetPointIndexes(curve())]).toEqual([1, 2]);
    expect([...targetPointIndexes(settle({ ...curve(), devTime: '1:00' }))]).toEqual([1, 2, 3]);
  });
});

describe('targetsSummary', () => {
  it('says a curve profile’s targets in one line, Total last', () => {
    expect(targetsSummary(toDraft(LIGHT, 'c'), 663)).toBe(
      '180 °C charge · dry end 5:05 at 150 °C · first crack 9:18 at 190 °C · 1:45 development · drop at 197 °C · 11:03',
    );
  });

  it('says a step profile’s without times', () => {
    expect(targetsSummary(toDraft(STEPS, 'c'), 489)).toBe(
      '180 °C charge · dry end at 150 °C · 1:30 development · drop at 197 °C · 8:09',
    );
  });
});
```

- [ ] **Step 3: Run it to see it fail**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles/target-draft.test.ts`
Expected: FAIL, `Failed to resolve import "./target-draft"`.

- [ ] **Step 4: Write `target-draft.ts`**

Create `apps/desktop/src/renderer/src/screens/profiles/target-draft.ts`:

```ts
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
  if (!was || !now || was.name !== now.name || before.steps.length !== after.steps.length) {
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
```

- [ ] **Step 5: Run it to see it pass**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles/target-draft.test.ts`
Expected: PASS, 16 tests.

- [ ] **Step 6: Write the failing screen tests**

In `apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx`, change the import `import { roastersWith, SIMULATOR } from '../../test/roasters';` to `import { roastersWith, SIMULATOR, SKYWALKER } from '../../test/roasters';`, and insert after the test `an edit undone by hand is no edit: no Edited badge, no Save` (it ends before `it('a step profile groups RoR min and max ...`):

```tsx
describe('targets lead the curve', () => {
  const MY_CURVE: AutoProfile = { ...CURVE, id: 'custom-c', name: 'My curve' };
  const openCurve = (api = fakeApi()) =>
    open(api, [...BUILT_INS, { profile: MY_CURVE, builtIn: false }], 'custom-c');

  it('a new development moves drop: Total follows, and Save keeps the new curve', async () => {
    const { api } = openCurve();
    expect(screen.getByLabelText('Total')).toHaveTextContent('10:00');
    await edit('Development', '1:00');
    expect(screen.getByLabelText('Total')).toHaveTextContent('9:30');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(api.saveProfile).toHaveBeenCalledWith({
      ...MY_CURVE,
      devTimeS: 60,
      curve: [
        { tS: 0, c: 180 },
        { tS: 64, c: 92 },
        { tS: 305, c: 150 },
        { tS: 510, c: 183.3 },
        { tS: 570, c: 197 },
      ],
    });
  });

  it('a target out of order says so on its cell, and Save waits', async () => {
    const { api } = openCurve();
    await edit('First crack', '4:00');
    expect(screen.getByRole('textbox', { name: 'First crack' })).toBeInvalid();
    expect(screen.getByText('After dry end (5:05)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(api.saveProfile).not.toHaveBeenCalled();
  });

  it("a step profile's dry end and the step that ends there are one value", async () => {
    open();
    await edit('Dry end', '155');
    expect(screen.getByRole('textbox', { name: 'Heat on end temperature' })).toHaveValue('155');
    await edit('Heat on end temperature', '148');
    expect(screen.getByRole('textbox', { name: 'Dry end' })).toHaveValue('148');
  });

  it("a curve profile's dry end moves its step's end and its point too", async () => {
    const { api } = openCurve();
    await edit('Dry end temp', '155');
    expect(screen.getByRole('textbox', { name: 'Heat on end temperature' })).toHaveValue('155');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    const [heatOn] = MY_CURVE.phases.slice(1);
    expect(api.saveProfile).toHaveBeenCalledWith({
      ...MY_CURVE,
      dryEndC: 155,
      // The turning point, 64/305 of the way to dry end, lifts 64/305 × 5 °C; first crack gets a point.
      curve: [
        { tS: 0, c: 180 },
        { tS: 64, c: 93 },
        { tS: 305, c: 155 },
        { tS: 510, c: 183.3 },
        { tS: 600, c: 197 },
      ],
      phases: MY_CURVE.phases.map((phase) =>
        phase === heatOn ? { ...phase, next: { on: 'bt', c: 155, backupS: 390 } } : phase,
      ),
    });
  });

  it("says the roaster's limit on Drop", async () => {
    renderApp(<ProfilesScreen />, {
      profiles: withMine,
      roasters: [{ ...SKYWALKER, maxTempC: 220 }],
      ...settingsOn('custom-1'),
    });
    await edit('Drop', '215');
    expect(screen.getByText('At most 212 °C on Skywalker')).toBeInTheDocument();
  });
});
```

- [ ] **Step 7: Run them to see them fail**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx -t "targets lead the curve"`
Expected: FAIL, `Unable to find a label with the text of: Total` and `Unable to find an accessible element with the role "textbox" and name "First crack"`.

- [ ] **Step 8: Write `TargetFields.tsx` and remove `TopValues.tsx`**

Create `apps/desktop/src/renderer/src/screens/profiles/TargetFields.tsx`:

```tsx
import { tempSymbol } from '@roastpilot/shared';
import { formatClock, NumberField, ReadValue } from '@roastpilot/ui';
import type { DraftErrors, ProfileDraft } from './profile-draft';

type TargetKey =
  | 'chargeC'
  | 'dryEndTime'
  | 'dryEndC'
  | 'firstCrackTime'
  | 'firstCrackC'
  | 'devTime'
  | 'dropC'
  | 'batchG';

interface TargetCell {
  key: TargetKey;
  label: string;
  /** `temp`: the draft's temperature unit. */
  unit?: 'temp' | 'g';
  /** One line under the field while it has no error. */
  hint?: string;
}

const CHARGE: TargetCell = { key: 'chargeC', label: 'Charge temp', unit: 'temp' };
const DEVELOPMENT: TargetCell = { key: 'devTime', label: 'Development' };
// The BT cap is drop + 3 °C: drawn on the preview, never typed.
const DROP: TargetCell = { key: 'dropC', label: 'Drop', unit: 'temp' };
// The batch it was tuned for: a different batch on the Roast screen runs off its plan.
const BATCH: TargetCell = { key: 'batchG', label: 'Tuned for', unit: 'g', hint: 'Batch size' };

/** A curve profile's: each moves its point on the curve, and the points between follow. */
const CURVE_CELLS: readonly TargetCell[] = [
  CHARGE,
  { key: 'dryEndTime', label: 'Dry end' },
  { key: 'dryEndC', label: 'Dry end temp', unit: 'temp' },
  { key: 'firstCrackTime', label: 'First crack' },
  { key: 'firstCrackC', label: 'First crack temp', unit: 'temp' },
  DEVELOPMENT,
  DROP,
];

/** A step profile's: its steps keep their own times, and dry end is one value with its step. */
const STEP_CELLS: readonly TargetCell[] = [
  CHARGE,
  { key: 'dryEndC', label: 'Dry end', unit: 'temp' },
  DEVELOPMENT,
  DROP,
];

/**
 * A profile's targets (docs/spec/ui.md, Profiles screen): charge, dry end, first crack (a curve
 * profile's), development and drop to type; Total, when it drops, shown; then the batch it was
 * tuned for.
 */
export function TargetFields({
  draft,
  errors,
  steps,
  totalS,
  readOnly,
  onChange,
}: {
  draft: ProfileDraft;
  errors: DraftErrors;
  steps: boolean;
  /** The planned drop, from the last profile that worked. */
  totalS: number | undefined;
  readOnly: boolean;
  onChange: (part: Partial<ProfileDraft>) => void;
}) {
  const field = ({ key, label, unit, hint }: TargetCell) => (
    <NumberField
      key={key}
      label={label}
      value={draft[key]}
      readOnly={readOnly}
      invalid={Boolean(errors[key])}
      hint={errors[key] ?? hint}
      {...(unit ? { unit: unit === 'temp' ? tempSymbol(draft.unit) : unit } : {})}
      onChange={(value) => {
        onChange({ [key]: value });
      }}
    />
  );
  return (
    <div className="grid grid-cols-4 items-start gap-3 xl:grid-cols-5">
      {(steps ? STEP_CELLS : CURVE_CELLS).map((cell) => field(cell))}
      <ReadValue label="Total" value={totalS === undefined ? '' : formatClock(totalS)} numeric />
      {field(BATCH)}
    </div>
  );
}
```

Run: `git rm apps/desktop/src/renderer/src/screens/profiles/TopValues.tsx`

- [ ] **Step 9: Wire the editor**

Replace the whole of `apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx` with:

```tsx
import { plannedDropS } from '@roastpilot/core';
import type { ProfileEntry } from '@roastpilot/shared';
import { cn, CollapsibleCard, RoastChart } from '@roastpilot/ui';
import { useMemo, useState, type ReactNode } from 'react';
import { useRecordCards } from '../../features/use-record-cards';
import { PAGE_WIDTH } from '../../lib/page-width';
import { useSettings } from '../../stores/use-stores';
import { useProfileLocked } from '../roast/use-active-profile';
import { CurvePointsTable } from './CurvePointsTable';
import { movePoint } from './draft-edits';
import { ProfileHeader } from './ProfileHeader';
import { isStepProfile, stepName, type DraftErrors, type ProfileDraft } from './profile-draft';
import { profilePreview } from './profile-preview';
import { StepsTable } from './StepsTable';
import { linkDryEnd, settleTargets, targetsSummary } from './target-draft';
import { TargetFields } from './TargetFields';
import { useProfileDraft } from './use-profile-draft';

const hasError = (errors: DraftErrors, keys: (key: string) => boolean): boolean =>
  Object.keys(errors).some(keys);

const TARGET_KEYS = new Set([
  'chargeC',
  'dryEndTime',
  'dryEndC',
  'firstCrackTime',
  'firstCrackC',
  'devTime',
  'dropC',
  'batchG',
]);

/**
 * One profile, as every record page (docs/spec/ui.md, Read and edit, Profiles screen): its header,
 * then its parts as cards: Targets, which lead the curve; the preview right under them so what you
 * shape stays in view; then its steps (and curve points). Edit works in place; which cards are open
 * is a setting.
 */
export function ProfileEditor({
  entry,
  onSelect,
}: {
  entry: ProfileEntry;
  onSelect: (id: string) => void;
}) {
  const state = useProfileDraft(entry);
  const { draft, errors, valid, change, limit } = state;
  const active = useSettings((s) => s.settings.autoProfile) === entry.profile.id;
  const locked = useProfileLocked();
  // Opens to read; Edit makes it a form (docs/spec/ui.md, Read and edit). An unsaved edit kept
  // from before opens as the form, so it shows.
  const [editing, setEditing] = useState(state.edited && !entry.builtIn);
  const readOnly = entry.builtIn || !editing;
  const steps = isStepProfile(entry.profile);
  // While a cell has a problem the chart keeps the last profile that worked.
  const [shown, setShown] = useState(valid ?? entry.profile);
  if (valid && valid !== shown) setShown(valid);
  const preview = useMemo(() => profilePreview(shown), [shown]);
  const totalS = plannedDropS(shown);
  // Targets lead (docs/spec/roast-control.md): dry end is one value with the step that ends there,
  // and a curve profile's points follow the targets.
  const edit = (next: ProfileDraft) => {
    const linked = linkDryEnd(draft, next);
    change(steps ? linked : settleTargets(linked, entry.profile, limit));
  };
  const curveDrag =
    valid && !readOnly && !steps
      ? {
          points: valid.curve.slice(1).map((p) => ({ t: p.tS, v: p.c })),
          onMove: (index: number, to: { t: number; v: number }) => {
            edit(movePoint(draft, valid, index, to));
          },
        }
      : undefined;
  const cards = useRecordCards(!readOnly, ['profile.values', 'profile.steps', 'profile.curve']);
  const card = (key: string, title: string, summary: string, problem: boolean, body: ReactNode) => (
    <CollapsibleCard
      title={title}
      summary={summary}
      open={cards.isOpen(key, problem)}
      onOpenChange={(open) => {
        cards.setOpen(key, open);
      }}
    >
      {body}
    </CollapsibleCard>
  );
  const stepsCard = card(
    'profile.steps',
    'Steps',
    draft.steps.map((step, i) => stepName(step, i)).join(' · '),
    hasError(errors, (k) => k.startsWith('steps.') || k.startsWith('soak')),
    <StepsTable draft={draft} errors={errors} steps={steps} readOnly={readOnly} onChange={edit} />,
  );
  return (
    <div className={cn('flex min-w-0 flex-1 flex-col gap-4', PAGE_WIDTH)}>
      <ProfileHeader
        entry={entry}
        state={state}
        active={active}
        locked={locked}
        editing={!readOnly}
        onEditingChange={setEditing}
        onSelect={onSelect}
      />
      {card(
        'profile.values',
        'Targets',
        targetsSummary(draft, totalS),
        hasError(errors, (k) => TARGET_KEYS.has(k)),
        <TargetFields
          draft={draft}
          errors={errors}
          steps={steps}
          totalS={totalS}
          readOnly={readOnly}
          onChange={(part) => {
            edit({ ...draft, ...part });
          }}
        />,
      )}
      <RoastChart
        title="Preview"
        height={200}
        layers={preview.layers}
        markers={preview.markers}
        drag={curveDrag}
        temperatureUnit={draft.unit}
      />
      {steps ? (
        stepsCard
      ) : (
        // Steps and curve points side by side, Steps the wider; stacked in a narrower window.
        <div className="grid items-start gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">{stepsCard}</div>
          {card(
            'profile.curve',
            'Curve points',
            `${String(draft.points.length)} points`,
            hasError(errors, (k) => k.startsWith('points.')),
            <CurvePointsTable draft={draft} errors={errors} readOnly={readOnly} onChange={edit} />,
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 10: Run the tests to see them pass**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles`
Expected: PASS (all files, including the four new screen tests).

- [ ] **Step 11: Check and commit**

Run: `corepack pnpm check` — expected: passes.

```sh
git add packages/core/src/index.ts apps/desktop/src/renderer/src/screens/profiles/target-draft.ts apps/desktop/src/renderer/src/screens/profiles/target-draft.test.ts apps/desktop/src/renderer/src/screens/profiles/TargetFields.tsx apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx
git commit -m "feat(profiles): targets lead the curve, and dry end is one value with its step" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

(`git rm` in Step 8 already staged the deletion of `TopValues.tsx`.)

---

## Task 7: RoastChart draws a level line

**Files:**

- Modify: `packages/ui/src/components/roast-chart/chart-layer.ts` (the `ChartAid` union, around line 86)
- Modify: `packages/ui/src/components/roast-chart/display-units.ts:21-38` (`layerIn`)
- Modify: `packages/ui/src/components/roast-chart/draw-aids.ts` (imports, aid filters, `aidsTop`, new `drawLevelLines`)
- Modify: `packages/ui/src/components/roast-chart/uplot-options.ts:6-13, 149`
- Test: `packages/ui/src/components/roast-chart/display-units.test.ts`, `packages/ui/src/components/RoastChart.test.tsx`
- Modify: `packages/ui/src/components/RoastChart.stories.tsx`
- Modify: `docs/design-system/components/RoastChart/README.md`, `docs/design-system/components/RoastChart/preview.html`

**Interfaces:**

- Consumes: `ChartColors` (`axis`, `font`), `plotPixelRatio(u)`, `FAINT_ALPHA` (draw-aids.ts), `tempSymbol`, `toUnit`, `TemperatureUnit` (`@roastpilot/shared`).
- Produces:
  - `interface LevelLineLayer { kind: 'level-line'; id: string; label: string; c: number }` (part of `ChartAid`)
  - `drawLevelLines(u: uPlot, aids: readonly ChartAid[], colors: ChartColors, unit: TemperatureUnit): void`

- [ ] **Step 1: Write the failing tests**

In `packages/ui/src/components/roast-chart/display-units.test.ts`, inside `describe('layersInUnit', ...)`, add:

```ts
it('converts a level line’s temperature', () => {
  expect(layersInUnit([{ kind: 'level-line', id: 'cap', label: 'Cap', c: 200 }], 'f')).toEqual([
    { kind: 'level-line', id: 'cap', label: 'Cap', c: 392 },
  ]);
});
```

In `packages/ui/src/components/RoastChart.test.tsx`, inside `describe('during a roast', ...)`, after the test `grows the temperature axis for a projection hotter than 250 °C`, add:

```tsx
it('grows the temperature axis for a level line above everything else', () => {
  const cap: ChartAid = { kind: 'level-line', id: 'cap', label: 'Cap', c: 260 };
  draw(<RoastChart title="Preview" layers={[roasting, cap]} temperatureFloorC={75} />);
  expect(created[0]?.opts.scales.temperature?.range({}, 92, 224, 'temperature')).toEqual([75, 300]);
});

it('draws a level line faint and dashed across the plot, named with its value at its right end', () => {
  const cap: ChartAid = { kind: 'level-line', id: 'cap', label: 'Cap', c: 200 };
  draw(<RoastChart title="Preview" layers={[roasting, cap]} />);
  const calls = runHooks(created[0], 'draw');
  expect(calls.filter((c) => c.name === 'setLineDash').map((c) => c.args)).toContainEqual([[4, 4]]);
  const path = calls
    .filter((c) => c.name === 'moveTo' || c.name === 'lineTo')
    .map((c) => [c.name, ...c.args]);
  expect(path).toEqual(
    expect.arrayContaining([
      ['moveTo', 0, 100],
      ['lineTo', 1000, 100],
    ]),
  );
  const label = calls.find((c) => c.name === 'fillText' && c.args[0] === 'Cap 200 °C');
  expect(label?.args).toEqual(['Cap 200 °C', 992, 96]);
  expect(label?.alpha).toBe(1);
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `corepack pnpm exec vitest run packages/ui/src/components/roast-chart/display-units.test.ts packages/ui/src/components/RoastChart.test.tsx`
Expected: FAIL: the level line passes through unconverted (`c: 200`, not 392), the range stays `[75, 250]`, and no `Cap 200 °C` text is drawn (`label` is `undefined`). Vitest doesn't typecheck, so the new `kind` runs before the type exists.

- [ ] **Step 3: Add the aid type**

In `packages/ui/src/components/roast-chart/chart-layer.ts`, replace

```ts
/** What the chart draws over or behind the lines: no legend entry, no hover value. */
export type ChartAid = NowLineLayer | ProjectionLayer | PhaseBandsLayer | TimeSpanLayer;
```

with

```ts
/**
 * A temperature to stay under, as a faint dashed line across the plot named with its value at its
 * right end ("Cap 200 °C"): the BT cap on the Profiles preview.
 */
export interface LevelLineLayer {
  kind: 'level-line';
  id: string;
  label: string;
  c: number;
}

/** What the chart draws over or behind the lines: no legend entry, no hover value. */
export type ChartAid =
  NowLineLayer | ProjectionLayer | PhaseBandsLayer | TimeSpanLayer | LevelLineLayer;
```

- [ ] **Step 4: Convert it to the unit shown**

In `packages/ui/src/components/roast-chart/display-units.ts`, in `layerIn`, add before `default:`:

```ts
    case 'level-line':
      return { ...layer, c: toUnit(layer.c, unit) };
```

- [ ] **Step 5: Draw it, and fit the axis to it**

In `packages/ui/src/components/roast-chart/draw-aids.ts`:

Add `import { tempSymbol, type TemperatureUnit } from '@roastpilot/shared';` as the first import, and add `LevelLineLayer,` to the type import list from `./chart-layer`.

After `const bandLayers = ...;` add:

```ts
const levelLines = (aids: readonly ChartAid[]): LevelLineLayer[] =>
  aids.filter((aid): aid is LevelLineLayer => aid.kind === 'level-line');
```

Replace `aidsTop` with:

```ts
/** The hottest point an aid draws on the temperature axis (a projection, a level line), in the unit shown. */
export function aidsTop(aids: readonly ChartAid[]): number | undefined {
  const values = [
    ...projections(aids)
      .filter((layer) => layer.axis === 'temperature')
      .flatMap((layer) => layer.points.flatMap((p) => (p.v === null ? [] : [p.v]))),
    ...levelLines(aids).map((line) => line.c),
  ];
  return values.length === 0 ? undefined : Math.max(...values);
}
```

At the end of the file add:

```ts
/** A level line's dashes, and how far its name keeps from the plot's right edge and above the line. */
const LEVEL_DASH_PX = [4, 4];
const LEVEL_LABEL_INSET_PX = 8;
const LEVEL_LABEL_GAP_PX = 4;

/**
 * Level lines: 1px `ink-muted`, faint, dashed 4 4, across the plot; each named with its value in
 * the unit shown ("Cap 200 °C"), `label` type at full strength, right-aligned at the plot's right
 * edge just above the line. A line off the temperature axis is left out.
 */
export function drawLevelLines(
  u: uPlot,
  aids: readonly ChartAid[],
  colors: ChartColors,
  unit: TemperatureUnit,
): void {
  const lines = levelLines(aids);
  if (lines.length === 0) return;
  const { ctx, bbox } = u;
  const ratio = plotPixelRatio(u);
  const right = bbox.left + bbox.width;
  ctx.save();
  ctx.lineWidth = ratio;
  ctx.strokeStyle = colors.axis;
  ctx.fillStyle = colors.axis;
  ctx.font = `500 ${String(13 * ratio)}px ${colors.font}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  for (const line of lines) {
    const y = u.valToPos(line.c, 'temperature', true);
    if (y < bbox.top || y > bbox.top + bbox.height) continue;
    ctx.globalAlpha = FAINT_ALPHA;
    ctx.setLineDash(LEVEL_DASH_PX.map((px) => px * ratio));
    ctx.beginPath();
    ctx.moveTo(bbox.left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillText(
      `${line.label} ${String(Math.round(line.c))} ${tempSymbol(unit)}`,
      right - LEVEL_LABEL_INSET_PX * ratio,
      y - LEVEL_LABEL_GAP_PX * ratio,
    );
  }
  ctx.restore();
}
```

In `packages/ui/src/components/roast-chart/uplot-options.ts`, add `drawLevelLines,` to the import list from `./draw-aids`, and in the `draw` hook after `drawProjections(u, aids(), colors);` add:

```ts
drawLevelLines(u, aids(), colors, unit);
```

- [ ] **Step 6: Run the tests to see them pass**

Run: `corepack pnpm exec vitest run packages/ui/src/components/roast-chart/display-units.test.ts packages/ui/src/components/RoastChart.test.tsx`
Expected: PASS.

- [ ] **Step 7: Story and design-system docs**

In `packages/ui/src/components/RoastChart.stories.tsx`, after `export const TimeSpanLight: Story = ...;` add:

```ts
/** The Profiles preview's BT cap: a faint dashed line named with its value at its right end. */
const cap: ChartAid = { kind: 'level-line', id: 'cap', label: 'Cap', c: 212 };
export const LevelLine: Story = {
  args: { ...roasting, layers: [phaseBands, temperature, ror, cap] },
};
export const LevelLineLight: Story = { ...LevelLine, globals: { theme: 'Light' } };
```

In `docs/design-system/components/RoastChart/README.md`:

- Replace layer 3, `3. Drop temperature line: \`critical-text\`, 1px dotted, labelled "Drop 212 °C".`, with `3. Level line (an aid, below): the BT cap on the Profiles preview.`
- Under `## Aids (during a roast)`, after the **Time span** bullet, add: `- **Level line:** a temperature to stay under, such as the BT cap on the Profiles preview: 1px \`ink-muted\` at 55 % opacity, dashed 4 4, across the plot, behind the projection's place in the stack; its name and value in the unit shown ("Cap 200 °C") in \`label\` style, \`ink-muted\` at full strength, right-aligned 8px in from the plot's right edge and 4px above the line. The temperature axis grows to fit it.`
- In `## Rules`, change `(\`now-line\`, \`projection\`, \`phase-bands\`)`to`(\`now-line\`, \`projection\`, \`phase-bands\`, \`time-span\`, \`level-line\`)`.

In `docs/design-system/components/RoastChart/preview.html`, replace

```html
<line x1="50" y1="81" x2="960" y2="81" stroke="var(--critical-text)" stroke-dasharray="2 6" />
<text x="58" y="75" fill="var(--critical-text)" font-size="12">Drop 212 °C</text>
```

with

```html
<!-- Level line (an aid): the BT cap, faint and dashed, named at its right end. -->
<line
  x1="50"
  y1="81"
  x2="960"
  y2="81"
  stroke="var(--ink-muted)"
  stroke-opacity="0.55"
  stroke-dasharray="4 4"
/>
<text x="952" y="77" text-anchor="end" fill="var(--ink-muted)" font-size="13" font-weight="500">
  Cap 212 °C
</text>
```

- [ ] **Step 8: Check and commit**

Run: `corepack pnpm check` — expected: passes.

```sh
git add packages/ui/src/components/roast-chart/chart-layer.ts packages/ui/src/components/roast-chart/display-units.ts packages/ui/src/components/roast-chart/display-units.test.ts packages/ui/src/components/roast-chart/draw-aids.ts packages/ui/src/components/roast-chart/uplot-options.ts packages/ui/src/components/RoastChart.test.tsx packages/ui/src/components/RoastChart.stories.tsx docs/design-system/components/RoastChart/README.md docs/design-system/components/RoastChart/preview.html
git commit -m "feat(ui): a level line aid on the roast chart, for the bt cap" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Task 8: The preview draws every target

**Files:**

- Modify: `apps/desktop/src/renderer/src/screens/roast/roast-chart-data.ts` (after `PLAN_STEP_S`, line 14; the `@roastpilot/ui` type import, line 10)
- Modify: `apps/desktop/src/renderer/src/screens/roast/roast-view.ts:63-79` (`phaseBands`)
- Modify: `apps/desktop/src/renderer/src/screens/profiles/profile-preview.ts` (imports; `profilePreview`)
- Test: `apps/desktop/src/renderer/src/screens/profiles/profile-preview.test.ts`
- Modify: `apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx` (preview layers)

**Interfaces:**

- Consumes: `profileTargets`, `turningPoint` (Task 2), `phaseBandEdges` (core), `LevelLineLayer` via `ChartAid` (Task 7), `PhaseBand` (`@roastpilot/ui`).
- Produces:
  - `phaseBandList(edges: { dryEndC: number; firstCrackC: number | undefined }): PhaseBand[]`
  - `profilePreview(profile: AutoProfile): { layers: LineLayer[]; aids: ChartAid[]; markers: ChartMarker[] }`

- [ ] **Step 1: Share the band list with the Roast screen (refactor, same output)**

In `apps/desktop/src/renderer/src/screens/roast/roast-chart-data.ts` change the type import to `import type { ChartMarker, ChartPoint, LineLayer, PhaseBand } from '@roastpilot/ui';` and add after `export const PLAN_STEP_S = 5;`:

```ts
/**
 * Drying, Maillard and development between their edges (`phaseBandEdges`), coolest first; with no
 * first crack, Maillard runs to the top (docs/spec/ui.md, Phase bands).
 */
export function phaseBandList({
  dryEndC,
  firstCrackC,
}: {
  dryEndC: number;
  firstCrackC: number | undefined;
}): PhaseBand[] {
  return [
    { label: 'Drying', toC: dryEndC },
    {
      label: 'Maillard',
      fromC: dryEndC,
      ...(firstCrackC === undefined ? {} : { toC: firstCrackC }),
    },
    ...(firstCrackC === undefined ? [] : [{ label: 'Development', fromC: firstCrackC }]),
  ];
}
```

In `apps/desktop/src/renderer/src/screens/roast/roast-view.ts`, replace the body of `phaseBands` (lines 63–79) with:

```ts
function phaseBands(input: RoastViewInput): PhaseBand[] {
  return phaseBandList(
    phaseBandEdges({
      profileDryEndC: input.profileDryEndC,
      expectedFirstCrackC: input.expectedFirstCrackC,
      dryEndAtC: eventBt(input.roast, 'dry-end'),
      firstCrackAtC: eventBt(input.roast, 'first-crack'),
    }),
  );
}
```

and add `import { phaseBandList } from './roast-chart-data';` after the line `import type { HeldView } from '../../stores/roast-view-store';` (`roast-view.ts` doesn't import `roast-chart-data` yet; `roast-chart-data.ts` doesn't import `roast-view.ts`, so there is no cycle).

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/roast`
Expected: PASS (unchanged output).

```sh
git add apps/desktop/src/renderer/src/screens/roast/roast-chart-data.ts apps/desktop/src/renderer/src/screens/roast/roast-view.ts
git commit -m "refactor(roast): one phase band list for the roast chart and the profile preview" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 2: Write the failing preview tests**

In `apps/desktop/src/renderer/src/screens/profiles/profile-preview.test.ts`, replace the end of the first test,

```ts
    expect(layer(preview, 'fan')?.points.map((p) => p.v)).toEqual([30, 30, 80, 80]);
    expect(preview.markers.map((m) => [m.id, m.t])).toEqual([
      ['dry-end', 305],
      ['drop', 489],
    ]);
  });
```

with

```ts
    expect(layer(preview, 'fan')?.points.map((p) => p.v)).toEqual([30, 30, 80, 80]);
  });

  it("marks a step profile's targets: first crack where its last step ends", () => {
    const preview = profilePreview(STEPS);
    expect(preview.markers.map((m) => [m.label, m.t])).toEqual([
      ['Charge', 0],
      ['TP', 64],
      ['Dry end', 305],
      ['First crack', 399],
      ['Drop', 489],
    ]);
    expect(preview.aids).toEqual([
      {
        kind: 'phase-bands',
        id: 'phase-bands',
        bands: [
          { label: 'Drying', toC: 150 },
          { label: 'Maillard', fromC: 150, toC: 191 },
          { label: 'Development', fromC: 191 },
        ],
      },
      { kind: 'level-line', id: 'cap', label: 'Cap', c: 200 },
    ]);
  });

  it("marks a curve profile's targets, the bands between them and the cap", () => {
    const preview = profilePreview(CURVE);
    expect(preview.markers.map((m) => [m.label, m.t])).toEqual([
      ['Charge', 0],
      ['TP', 64],
      ['Dry end', 305],
      ['First crack', 510],
      ['Drop', 600],
    ]);
    expect(preview.aids).toEqual([
      {
        kind: 'phase-bands',
        id: 'phase-bands',
        bands: [
          { label: 'Drying', toC: 150 },
          { label: 'Maillard', fromC: 150, toC: 183.3 },
          { label: 'Development', fromC: 183.3 },
        ],
      },
      { kind: 'level-line', id: 'cap', label: 'Cap', c: 200 },
    ]);
  });

  it('redraws the drop and the cap with the targets', () => {
    const preview = profilePreview({
      ...CURVE,
      capC: 205,
      curve: [...CURVE.curve.slice(0, -1), { tS: 570, c: 202 }],
    });
    expect(preview.markers.find((m) => m.id === 'drop')?.t).toBe(570);
    expect(preview.aids.at(-1)).toEqual({ kind: 'level-line', id: 'cap', label: 'Cap', c: 205 });
  });
```

- [ ] **Step 3: Run it to see it fail**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles/profile-preview.test.ts`
Expected: FAIL, `expected [ [ 'Dry end', 305 ], [ 'Drop', 489 ] ] to deeply equal [ [ 'Charge', 0 ], …`, and `preview.aids` is `undefined`.

- [ ] **Step 4: Draw every target**

In `apps/desktop/src/renderer/src/screens/profiles/profile-preview.ts` replace the imports with:

```ts
import {
  phaseBandEdges,
  plannedCurve,
  profileTargets,
  smoothCurve,
  timeAtC,
  turningPoint,
} from '@roastpilot/core';
import type { AutoProfile, CurvePoint, ProfilePhase } from '@roastpilot/shared';
import type { ChartAid, ChartMarker, ChartPoint, LineLayer } from '@roastpilot/ui';
import { phaseBandList, PLAN_STEP_S } from '../roast/roast-chart-data';
```

and replace everything from the `/**` comment above `export function profilePreview` to the end of the file with:

```ts
/** A target's line on the preview, named as the Roast screen names it. */
const marker = (id: string, label: string, t: number): ChartMarker => ({
  id,
  label,
  t,
  tone: 'ink',
});

/**
 * The Profiles screen's chart (docs/spec/ui.md, Profiles screen): the planned curve dashed, heater
 * and fan as planned steps; every target as the Roast screen marks it (charge, the turning point,
 * dry end, first crack, drop), the phase bands between them, and the BT cap as a level line.
 */
export function profilePreview(profile: AutoProfile): {
  layers: LineLayer[];
  aids: ChartAid[];
  markers: ChartMarker[];
} {
  // Drawn and timed along the same smooth curve Auto follows.
  const curve = smoothCurve(plannedCurve(profile), PLAN_STEP_S);
  const dropS = curve.at(-1)?.tS ?? 0;
  const heater: ChartPoint[] = [];
  const fan: ChartPoint[] = [];
  let startS = 0;
  for (const phase of profile.phases) {
    heater.push({ t: startS, v: heatPct(phase) });
    fan.push({ t: startS, v: phase.fanPct });
    startS = phaseEnd(phase, startS, curve);
  }
  const last = profile.phases.at(-1);
  if (last) {
    heater.push({ t: dropS, v: heatPct(last) });
    fan.push({ t: dropS, v: last.fanPct });
  }
  const output = (id: string, label: string, tone: 'heat' | 'air', points: ChartPoint[]) =>
    ({ id, label, axis: 'output', tone, width: 2, step: true, points }) as const;
  const { dryEnd, firstCrack } = profileTargets(profile);
  const edges = phaseBandEdges({
    profileDryEndC: dryEnd.c,
    expectedFirstCrackC: firstCrack.c,
    dryEndAtC: undefined,
    firstCrackAtC: undefined,
  });
  return {
    layers: [
      {
        id: 'plan',
        label: 'Plan',
        axis: 'temperature',
        tone: 'target',
        width: 2,
        dash: [6, 6],
        points: curve.map((p) => ({ t: p.tS, v: p.c })),
      },
      output('heater', 'Heater', 'heat', heater),
      output('fan', 'Fan', 'air', fan),
    ],
    aids: [
      { kind: 'phase-bands', id: 'phase-bands', bands: phaseBandList(edges) },
      { kind: 'level-line', id: 'cap', label: 'Cap', c: profile.capC },
    ],
    markers: [
      marker('charge', 'Charge', 0),
      marker('turning-point', 'TP', turningPoint(profile).tS),
      marker('dry-end', 'Dry end', dryEnd.tS),
      marker('first-crack', 'First crack', firstCrack.tS),
      marker('drop', 'Drop', dropS),
    ],
  };
}
```

(`phaseEnd` and `heatPct` above it stay as they are.)

In `apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx`, after `const preview = useMemo(() => profilePreview(shown), [shown]);` add

```ts
// Bands behind the lines; a new array only when the preview changes, so the chart isn't redrawn.
const layers = useMemo(() => [...preview.aids, ...preview.layers], [preview]);
```

and change `layers={preview.layers}` to `layers={layers}`.

- [ ] **Step 5: Run the tests to see them pass**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles apps/desktop/src/renderer/src/screens/roast`
Expected: PASS.

- [ ] **Step 6: Check and commit**

Run: `corepack pnpm check` — expected: passes.

```sh
git add apps/desktop/src/renderer/src/screens/profiles/profile-preview.ts apps/desktop/src/renderer/src/screens/profiles/profile-preview.test.ts apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx
git commit -m "feat(profiles): the preview marks every target, its phase bands and the cap" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Task 9: Fine-tune curve, with the target points locked

**Files:**

- Modify: `apps/desktop/src/renderer/src/screens/profiles/draft-edits.ts` (imports; `addPoint`, lines 44–47)
- Test: `apps/desktop/src/renderer/src/screens/profiles/profile-draft.test.ts` (`describe('adding and removing')`)
- Modify: `apps/desktop/src/renderer/src/screens/profiles/CurvePointsTable.tsx` (whole file)
- Modify: `apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx` (`curveDrag`, `useRecordCards`, the curve card)
- Test: `apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx`

**Interfaces:**

- Consumes: `targetPointIndexes` (Task 6), `reader()` (`lib/draft-reader.ts`), `movePoint` (unchanged).
- Produces:
  - `addPoint(draft: ProfileDraft): ProfileDraft` — now before drop.
  - `CurvePointsTable(props: { draft: ProfileDraft; errors: DraftErrors; locked: ReadonlySet<number>; readOnly: boolean; onChange: (next: ProfileDraft) => void })`

- [ ] **Step 1: Write the failing tests**

In `apps/desktop/src/renderer/src/screens/profiles/profile-draft.test.ts`, inside `describe('adding and removing', ...)`, add:

```ts
it('adds a point before drop, halfway from the one before', () => {
  expect(addPoint(toDraft(CURVE, 'c')).points).toEqual([
    { time: '1:04', c: '92' },
    { time: '5:05', c: '150' },
    { time: '7:33', c: '174' },
    { time: '10:00', c: '197' },
  ]);
});
```

In `apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx`:

- In `a curve profile has curve points and no durations`, change `{ name: 'Curve points' }` to `{ name: 'Fine-tune curve' }`.
- In `shows the preview right under the top values, then the steps, then the curve points`, change the expected list to `['Profile', 'Targets', 'Preview', 'Steps', 'Fine-tune curve']`.
- Inside `describe('targets lead the curve', ...)` (Task 6) add:

```tsx
it('Fine-tune curve starts folded, even in Edit, and locks the points the targets set', async () => {
  openCurve();
  await startEditing();
  const fineTune = screen.getByRole('button', { name: 'Fine-tune curve' });
  expect(fineTune).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(fineTune);
  const card = within(screen.getByRole('region', { name: 'Fine-tune curve' }));
  expect(card.getByRole('textbox', { name: 'Point 1 time' })).toHaveValue('1:04');
  expect(card.queryByRole('textbox', { name: 'Point 2 time' })).toBeNull();
  expect(card.getByLabelText('Point 2 time')).toHaveTextContent('5:05');
  expect(card.getAllByText('Set in Targets')).toHaveLength(2);
  expect(card.queryByRole('button', { name: 'Remove point 2' })).toBeNull();
  expect(card.getByRole('button', { name: 'Remove point 1' })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles/profile-draft.test.ts apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx`
Expected: FAIL: `addPoint` appends a copy of drop (`{ time: '10:00', c: '197' }` last twice); `Unable to find role="button" and name "Fine-tune curve"`; the region list still ends `'Curve points'`.

- [ ] **Step 3: Add a point before drop**

In `apps/desktop/src/renderer/src/screens/profiles/draft-edits.ts`, add `import { reader } from '../../lib/draft-reader';` after the `@roastpilot/ui` import, and replace `addPoint` with:

```ts
/**
 * A new point before drop, halfway in time and temperature from the point before it (charge for
 * the first), for you to adjust; blank while either isn't readable. Drop stays the last point.
 */
export function addPoint(draft: ProfileDraft): ProfileDraft {
  const drop = draft.points.at(-1);
  if (!drop) return { ...draft, points: [{ time: '', c: '' }] };
  const before = draft.points.at(-2);
  const read = reader();
  const fromS = before ? read.clock('from', before.time) : 0;
  const toS = read.clock('to', drop.time);
  const fromC = read.number('fromC', before?.c ?? draft.chargeC);
  const toC = read.number('toC', drop.c);
  const point =
    Object.keys(read.errors).length > 0
      ? { time: '', c: '' }
      : {
          time: formatClock(Math.round((fromS + toS) / 2)),
          c: String(Math.round((fromC + toC) / 2)),
        };
  return { ...draft, points: [...draft.points.slice(0, -1), point, drop] };
}
```

- [ ] **Step 4: Lock the target points in the table**

Replace the whole of `apps/desktop/src/renderer/src/screens/profiles/CurvePointsTable.tsx` with:

```tsx
import { tempSymbol } from '@roastpilot/shared';
import { Button, formatClock, NumberField } from '@roastpilot/ui';
import { Plus, X } from 'lucide-react';
import { addPoint, removePoint } from './draft-edits';
import type { DraftErrors, ProfileDraft } from './profile-draft';

/**
 * The points a curve profile follows, in the Fine-tune curve card; the first is always charge temp
 * at 0:00. Points the targets set (`locked`) show as text with "Set in Targets", so each value has
 * one place to change it.
 */
export function CurvePointsTable({
  draft,
  errors,
  locked,
  readOnly,
  onChange,
}: {
  draft: ProfileDraft;
  errors: DraftErrors;
  /** Indexes of the points after charge that are targets. */
  locked: ReadonlySet<number>;
  readOnly: boolean;
  onChange: (next: ProfileDraft) => void;
}) {
  const setPoint = (index: number, change: Partial<ProfileDraft['points'][number]>) => {
    onChange({
      ...draft,
      points: draft.points.map((point, i) => (i === index ? { ...point, ...change } : point)),
    });
  };
  return (
    // In the page's Fine-tune curve card, which names it.
    <div className="flex max-w-sm min-w-0 flex-col gap-2 xl:max-w-none">
      <p className="text-body text-ink-muted">
        {formatClock(0)} · {draft.chargeC} {tempSymbol(draft.unit)} (charge temp)
      </p>
      {draft.points.map((point, index) => {
        const timeError = errors[`points.${String(index)}.time`];
        const tempError = errors[`points.${String(index)}.c`];
        const target = locked.has(index);
        return (
          <div key={String(index)} className="flex items-start gap-2">
            <NumberField
              label={`Point ${String(index + 1)} time`}
              hideLabel
              className="flex-1"
              value={point.time}
              readOnly={readOnly || target}
              invalid={Boolean(timeError)}
              hint={timeError}
              onChange={(time) => {
                setPoint(index, { time });
              }}
            />
            <NumberField
              label={`Point ${String(index + 1)} temperature`}
              hideLabel
              className="flex-1"
              unit={tempSymbol(draft.unit)}
              value={point.c}
              readOnly={readOnly || target}
              invalid={Boolean(tempError)}
              hint={tempError ?? (target ? 'Set in Targets' : undefined)}
              onChange={(c) => {
                setPoint(index, { c });
              }}
            />
            {readOnly ? null : (
              // Every row keeps the remove button's width, so the columns line up.
              <div className="flex w-12 shrink-0 justify-center">
                {target ? null : (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove point ${String(index + 1)}`}
                    icon={<X aria-hidden="true" />}
                    onClick={() => {
                      onChange(removePoint(draft, index));
                    }}
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
      {readOnly ? null : (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          icon={<Plus aria-hidden="true" />}
          onClick={() => {
            onChange(addPoint(draft));
          }}
        >
          Add point
        </Button>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Fold the card, rename it, and drag only hand-set points**

In `apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx`:

Change the import from `./target-draft` to `import { linkDryEnd, settleTargets, targetPointIndexes, targetsSummary } from './target-draft';`.

Replace the `curveDrag` constant with:

```ts
const targetPoints = targetPointIndexes(draft);
// Only hand-set points drag: dry end, first crack and drop move with the Targets card.
const handSet = draft.points.flatMap((_, i) => (targetPoints.has(i) ? [] : [i]));
const curveDrag =
  valid && !readOnly && !steps
    ? {
        points: handSet.flatMap((i) => {
          const point = valid.curve[i + 1];
          return point ? [{ t: point.tS, v: point.c }] : [];
        }),
        onMove: (k: number, to: { t: number; v: number }) => {
          const index = handSet[k];
          if (index !== undefined) edit(movePoint(draft, valid, index, to));
        },
      }
    : undefined;
```

Replace `const cards = useRecordCards(!readOnly, ['profile.values', 'profile.steps', 'profile.curve']);` with:

```ts
// Fine-tune curve stays folded on Edit: the Targets card is where a curve is shaped.
const cards = useRecordCards(!readOnly, ['profile.values', 'profile.steps']);
```

Replace the curve card with:

```tsx
{
  card(
    'profile.curve',
    'Fine-tune curve',
    `${String(draft.points.length)} points`,
    hasError(errors, (k) => k.startsWith('points.')),
    <CurvePointsTable
      draft={draft}
      errors={errors}
      locked={targetPoints}
      readOnly={readOnly}
      onChange={edit}
    />,
  );
}
```

and change the comment above that grid to `// Steps and Fine-tune curve side by side, Steps the wider; stacked in a narrower window.`

- [ ] **Step 6: Run the tests to see them pass**

Run: `corepack pnpm exec vitest run apps/desktop/src/renderer/src/screens/profiles`
Expected: PASS.

- [ ] **Step 7: Check and commit**

Run: `corepack pnpm check` — expected: passes.

```sh
git add apps/desktop/src/renderer/src/screens/profiles/draft-edits.ts apps/desktop/src/renderer/src/screens/profiles/profile-draft.test.ts apps/desktop/src/renderer/src/screens/profiles/CurvePointsTable.tsx apps/desktop/src/renderer/src/screens/profiles/ProfileEditor.tsx apps/desktop/src/renderer/src/screens/profiles/ProfilesScreen.test.tsx
git commit -m "feat(profiles): curve points fold into fine-tune curve, target points locked" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Task 10: Specs, design system, changelog, screenshots, full check

**Files:**

- Modify: `docs/spec/roast-control.md` (after "A curve profile is usually: …", before `### Milestone builder (milestone 8)`)
- Modify: `docs/spec/ui.md` (Profiles screen section, lines 99–125)
- Modify: `docs/design-system/README.md` (Layout, "Profile editor:" bullet)
- Modify: `CHANGELOG.md` (`## [Unreleased]`)
- Modify: `docs/images/*.png` (only those `pnpm screenshots` changes)

**Interfaces:** none (documentation).

- [ ] **Step 1: roast-control.md**

In `## Built-in Skywalker profiles`, replace `- A step profile's dashed curve comes from its steps: charge, the turning point, each step's end at its planned time, then the BT cap at the planned drop.` with `- A step profile's dashed curve comes from its steps: charge, the turning point, each step's end at its planned time, then the drop temperature (the BT cap − 3 °C) at the planned drop.`

Insert before `### Milestone builder (milestone 8)`:

```md
### Targets lead the curve

You set a profile's targets and its curve follows (the Profiles screen's Targets card). Nothing new
is saved: a profile keeps its curve points, `devTimeS`, `capC` and `dryEndC`, and Auto, saved
roasts' copies of their profile and profile files read it as before.

| Target      | Read from the profile                                                  | An edit moves                                   |
| ----------- | ---------------------------------------------------------------------- | ----------------------------------------------- |
| Charge      | `chargeC`, the first point                                             | `chargeC` and the first point                   |
| Dry end     | where the smooth curve first reaches `dryEndC` after the turning point | `dryEndC` and the dry-end point                 |
| First crack | the curve at drop − `devTimeS`                                         | the first-crack point; development is kept      |
| Development | `devTimeS`                                                             | `devTimeS` and the drop point's time            |
| Drop        | the planned curve's last point (a step profile's: the cap − 3 °C)      | the last point's temp, and the cap: drop + 3 °C |
| Total       | first crack + development (shown, not edited)                          | –                                               |

- **Stretching:** the targets split the curve into charge → dry end → first crack → drop. A point between two targets keeps its share of the way between them in time, and in temperature when it lies between theirs; a point outside their temperatures (the turning point, below charge and dry end) moves with them by its share of the time. On Light · Curve, First crack 9:18 → 8:30 moves 6:19 165 °C to 6:05 and 7:57 180 °C to 7:24, and drop to 10:15; Development 1:45 → 0:45 moves drop to 10:03; Charge 180 → 190 °C lifts the turning point from 87 to 94.5 °C.
- **Missing points:** where a profile has no point at dry end or first crack, the first target edit puts one in, read off the curve, so its shape stays. A hand-set point that would round onto a target's second gives way.
- **The cap** is drop + 3 °C, set when Drop changes; a saved cap set otherwise is kept until then.
- **Checks**, one line next to the field, Save waiting until there are none: dry end after the turning point and before first crack; temperatures rising from dry end to first crack to drop; development 0:30–10:00 and a total of at most 18:00 (on Development); charge 100–230 °C; the cap at most 235 °C and 5 °C under the roaster's max temperature, said on Drop ("At most 232 °C on Skywalker").
- **Dry end and its step:** on step and curve profiles alike, Dry end is one value with the step whose end temperature is the same (Heat on, on Light · Steps and Light · Curve): change either and both change, and on a curve profile the dry-end point moves too. With no such step, Dry end sets only the dry-end temperature.
- **Step profiles:** the targets are read off the planned curve, which ends at the drop (the cap − 3 °C). Development and Drop set the planned drop; the steps keep their own times, which are backups, not targets.
- **The turning point** is not a target: it follows charge and batch, and is drawn where the curve is lowest.
```

- [ ] **Step 2: ui.md, Profiles screen**

Replace the bullet starting `- Top values: charge temp, dry-end temp, development time, BT cap, and "Tuned for"` with:

```md
- **Targets** ([roast-control.md](roast-control.md#targets-lead-the-curve)): a curve profile's Targets card has Charge temp, Dry end and Dry end temp, First crack and First crack temp, Development, Drop and Total (first crack + development, shown, not edited), then "Tuned for" (g, hint "Batch size"): the batch the profile was tuned for. A step profile's has Charge temp, Dry end (a temperature), Development, Drop and Total (its planned drop). On both kinds Dry end is one value with the step that ends there. There is no BT cap field: the cap is drop + 3 °C. Each edit reshapes the curve as you type.
```

In the Steps table bullet, replace `a curve profile has end temp, heat estimate, fan and backup time, plus a table of curve points (time, temp).` with `a curve profile has end temp, heat estimate, fan and backup time; its curve points are in the Fine-tune curve card.`

Replace the `- **Layout:**` bullet with:

```md
- **Layout:** as every record page (see [Read and edit](#app-frame)): the header, then a Targets card (folded: "180 °C charge · dry end 5:05 at 150 °C · first crack 9:18 at 190 °C · 1:45 development · drop at 197 °C · 11:03"; a step profile's has no times), then the preview chart right under them (what you're shaping stays in view), then the Steps card (folded: the steps' names) and, for a curve profile, the Fine-tune curve card ("8 points"), folded until you open it, Edit included; whether it is open is kept like the other cards. A curve profile puts Steps and Fine-tune curve side by side, Steps the wider; below 1280 px of window they stack, Steps first. A step profile's Steps take the full width.
- **Fine-tune curve:** the curve points after charge. Points that are targets (dry end, first crack, drop) show as text with "Set in Targets" under them and no Remove, so each value has one place to change it. Add point puts a new point before drop, halfway from the point before.
```

Replace the bullet `- A preview chart shows the planned curve and the heater and fan steps, and updates as you type. Problems show next to the cell, one line each, and Save waits until there are none.` with:

```md
- A preview chart shows the planned curve and the heater and fan steps, every target as the Roast screen marks it (Charge, TP, Dry end, First crack, Drop), the phase bands between them, and the BT cap as a faint dashed line named "Cap 200 °C" at its right end; it updates as you type. Problems show next to the cell, one line each ("After dry end (5:05)", "At most 232 °C on Skywalker"), and Save waits until there are none.
```

Replace the `- **Drag points:**` bullet with:

```md
- **Drag points:** on your own curve profile, drag a hand-set point on the preview chart; it stays between its neighbours and under the BT cap. Target points (dry end, first crack, drop) have no handle: they move with the Targets card.
```

- [ ] **Step 3: design-system README**

In `docs/design-system/README.md`, replace the bullet beginning `- Profile editor: header, top values, then the Preview chart` with:

```md
- Profile editor: header, Targets, then the Preview chart right under them (what you shape stays in view), then the tables. A curve profile's Steps and Fine-tune curve sit side by side from 1280px (`xl`), Steps two thirds, Fine-tune curve one third, `space-4` apart; below that they stack, Steps first. A step profile's Steps take the full width. Fine-tune curve starts folded; its target points read as text with "Set in Targets".
```

- [ ] **Step 4: CHANGELOG**

Under `## [Unreleased]` add:

```md
### Changed

- **Profile targets lead the curve:** a profile's Targets card holds charge, dry end, first
  crack, development and drop, with Total beside them, and the curve follows as you type. Change
  development and drop moves; change first crack and the points between it and dry end stretch to
  keep their place. The BT cap is drop + 3 °C, drawn on the preview with charge, the turning
  point, dry end, first crack, drop and the phase bands; a step profile's dashed curve now ends at
  its drop, not its cap. Dry end is one value with the step that ends there. Curve points fold away into Fine-tune curve, where the target
  points are locked.
```

- [ ] **Step 5: Format, screenshots, full check**

Run: `npx prettier --write docs/spec/roast-control.md docs/spec/ui.md docs/design-system/README.md CHANGELOG.md`

Run: `corepack pnpm screenshots` — regenerates `docs/images/*.png` in headless Chrome. Then `git status --short docs/images` lists what changed (the Profiles scene is Light · Steps with its Targets card open).

Run a UI check per `.claude/skills/ui-check/SKILL.md` on a throwaway data folder: open Profiles › Light · Curve › Duplicate, Edit; type Development 0:45 and see Total 10:03 and the Drop line at 10:03; type Drop 202 and see "Cap 205 °C"; open Fine-tune curve and see 5:05, 9:18 and the last point locked.

Run: `corepack pnpm check` — expected: passes.

- [ ] **Step 6: Commit**

```sh
git add docs/spec/roast-control.md docs/spec/ui.md docs/design-system/README.md CHANGELOG.md docs/images
git commit -m "docs: profile targets lead the curve in the specs, design system and changelog" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Self-review

**Spec coverage** (design section → task):

- Targets lead; six values; Total shown → Tasks 5, 6 (`TargetFields`, `ReadValue` Total).
- Turning point not a target, drawn → Task 2 (`turningPoint`), Task 8 (TP marker); its lift with charge (87 → 94.5 °C) is user-approved and tested in Task 3.
- Cap automatic = drop + 3, drawn → Task 5 (`fromDraft` cap), Task 3 (`withTargets`), Tasks 7 and 8 (level line "Cap 200 °C").
- Hand-set points stretch → Task 3 (`stretched`, `reshaped`), Task 6 (`settleTargets`).
- Curve points folded as "Fine-tune curve", closed by default, open state kept → Task 9 (`profile.curve` key kept, not in the Edit list; `DEFAULT_OPEN_CARDS` already leaves it out).
- Dry end is one value with its step on both kinds → Task 6 (`linkDryEnd` wired for both; draft tests on Light · Steps and Light · Curve, screen tests on both). Development and Drop set the planned drop → Task 5 (cap from Drop); a step profile's planned curve ends at the drop → Task 1.
- Option B, no schema/migration, Auto unchanged → nothing in `packages/shared/src/profile*.ts` or `packages/storage` changes; in `packages/core/src/auto` only `steps-curve.ts`, which Auto doesn't read.
- Folded summary text → Task 6 (`targetsSummary`, tested with the design's exact string).
- Reading targets (charge, drop, first crack at drop − devTimeS, dry end where the curve first reaches `dryEndC` after TP) → Task 2.
- Inserting a missing dry-end / first-crack point on first edit, shape unchanged → Task 3 (two tests, shape within 0.5 °C).
- Edit examples: Development 1:45 → 0:45 (drop 10:03, 197 °C), First crack 9:18 → 8:30 (6:19 → 6:05, drop 10:15), Drop 197 → 202 (cap 205), Charge 180 → 190 (TP 87 → 94.5) → Task 3 tests with exact numbers.
- Checks (order, rising temps, development 0:30–10:00, total ≤ 18:00, charge 100–230, roaster limit on Drop) → Task 4; shown on the field and blocking Save → Tasks 5, 6.
- Preview: charge, TP, bands, dry end, first crack, drop lines, cap line; redraws as you type → Tasks 7, 8; the step preview's dashed curve ends at the drop → Task 1.
- Step-profile Targets card fields and chart markers → Tasks 6, 8.
- Fine-tune locked target points "Set in Targets"; dragging within neighbours → Task 9.
- Units in core: `profileTargets`, `withTargets` → Tasks 2, 3 (the dry-end link is in the editor draft, see Decisions).
- Testing: core round trip (`toBe` same profile), examples, insertion, checks; UI: Development reshapes Total and the saved curve, a check blocks Save, dry end links on both kinds, Fine-tune closed with locked points → Tasks 1–6, 9. Roast controller tests untouched; Task 1 Step 4 runs every `plannedCurve` caller's tests.
- Out of scope respected: no Auto change, milestone builder untouched, no batch scaling.

**Placeholder scan:** no TBD/TODO; every code step has full code; every test step has full test code, the command and the expected failure; every commit has its exact command.

**Name consistency:** `plannedCurve` (Task 1, signature unchanged); `ProfileTargets`, `profileTargets`, `turningPoint`, `sameTargets`, `tenthC` (Task 2); `withTargets` (Task 3); `checkTargets`, `maxDropC`, `TargetField`, `TargetIssue`, `TargetLimits` (Task 4); `DropLimit`, `ProfileDraft.{dryEndTime, firstCrackTime, firstCrackC, dropC, applied}` (Task 5); `settleTargets`, `linkDryEnd`, `targetPointIndexes`, `targetsSummary`, `TargetFields` (Task 6); `LevelLineLayer`, `drawLevelLines` (Task 7); `phaseBandList`, `profilePreview` returning `{ layers, aids, markers }` (Task 8); `CurvePointsTable` `locked` prop (Task 9). Cell keys (`chargeC`, `dryEndTime`, `dryEndC`, `firstCrackTime`, `firstCrackC`, `devTime`, `dropC`) are the same in `TargetField`, `TARGET_KEYS`, `TargetFields` and the error map. Index exports appear in the task that first uses them (Task 5: `checkTargets`, `maxDropC`, `profileTargets`, `turningPoint`, `ProfileTargets`; Task 6: `sameTargets`, `withTargets`), so knip passes at every commit.

**Numbers checked:** the core and draft-level expectations (Tasks 1–6, 8) were computed by running this plan's code, with the Task 1 `plannedCurve`, against copies of the repo's `monotone-curve.ts`, `steps-curve.ts` and the renderer test fixtures, with vitest and a strict `tsc` (repo `tsconfig.base.json`) passing.
