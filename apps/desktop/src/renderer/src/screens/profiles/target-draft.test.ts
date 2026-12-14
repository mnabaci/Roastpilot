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
