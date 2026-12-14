import { describe, expect, it } from 'vitest';
import { CURVE, STEPS } from '../../test/profiles';
import { addPoint, addStep, removePoint, removeStep } from './draft-edits';
import { fromDraft, toDraft, type ProfileDraft } from './profile-draft';

const steps = () => toDraft(STEPS, 'c');
const withStep = (draft: ProfileDraft, index: number, change: object): ProfileDraft => ({
  ...draft,
  steps: draft.steps.map((step, i) => (i === index ? { ...step, ...change } : step)),
});
const errorsOf = (draft: ProfileDraft, base = STEPS) => {
  const result = fromDraft(draft, base);
  return result.ok ? {} : result.error;
};

describe('toDraft and fromDraft', () => {
  it('gives a step profile back unchanged', () => {
    expect(fromDraft(steps(), STEPS)).toEqual({ ok: true, value: STEPS });
  });

  it('gives a curve profile back unchanged', () => {
    expect(fromDraft(toDraft(CURVE, 'c'), CURVE)).toEqual({ ok: true, value: CURVE });
  });

  it('shows times as m:ss', () => {
    expect(steps().devTime).toBe('1:30');
    expect(steps().steps[0]).toMatchObject({ time: '4:05', backup: '6:30', endC: '150' });
  });

  it('one end temperature sets both the target and the trigger', () => {
    const result = fromDraft(withStep(steps(), 0, { endC: '155' }), STEPS);
    if (!result.ok) throw new Error('expected a profile');
    const [, step] = result.value.phases;
    expect(step?.heat).toMatchObject({ endC: 155 });
    expect(step?.next).toMatchObject({ c: 155 });
  });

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

  it('charge temp is also where the curve starts', () => {
    const result = fromDraft({ ...steps(), chargeC: '170' }, STEPS);
    if (!result.ok) throw new Error('expected a profile');
    expect(result.value.curve[0]).toEqual({ tS: 0, c: 170 });
  });
});

describe('in °F', () => {
  const inF = () => toDraft(STEPS, 'f');

  it('shows temperatures whole and RoR × 1.8, never + 32', () => {
    // Charge 180 °C is 356 °F; the first step’s RoR 14 °C/min is 25.2 °F/min.
    expect(inF()).toMatchObject({
      unit: 'f',
      chargeC: String(Math.round(STEPS.chargeC * 1.8 + 32)),
    });
    const step = inF().steps.find((s) => s.rorMin !== '');
    const phase = STEPS.phases.find((p) => p.heat.mode === 'target');
    if (phase?.heat.mode !== 'target') throw new Error('expected a target step');
    expect(step?.rorMin).toBe(String(Math.round(phase.heat.rorMin * 18) / 10));
  });

  it('gives the profile back unchanged when nothing was typed', () => {
    expect(fromDraft(inF(), STEPS)).toEqual({ ok: true, value: STEPS });
  });

  it('reads a typed °F back to °C, and shows it as typed again', () => {
    // Drop 419 °F is 215 °C, so the cap is 218 °C.
    const typed = { ...inF(), dropC: '419', chargeC: '400' };
    const result = fromDraft(typed, STEPS);
    if (!result.ok) throw new Error('expected a profile');
    expect(result.value).toMatchObject({ capC: 218, chargeC: 204.4 });
    expect(toDraft(result.value, 'f')).toMatchObject({ dropC: '419', chargeC: '400' });
  });

  it('keeps every untouched value exact when one cell changes', () => {
    const result = fromDraft({ ...inF(), name: 'Renamed' }, STEPS);
    expect(result).toEqual({ ok: true, value: { ...STEPS, name: 'Renamed' } });
  });

  it('reads a typed RoR as a rate, without − 32', () => {
    const typed = withStep(inF(), 0, { rorMin: '18', rorMax: '21.6' });
    const result = fromDraft(typed, STEPS);
    if (!result.ok) throw new Error('expected a profile');
    expect(result.value.phases[1]?.heat).toMatchObject({ rorMin: 10, rorMax: 12 });
  });

  it('says its limits in °F', () => {
    expect(errorsOf({ ...inF(), dropC: '460' })).toMatchObject({ dropC: 'At most 450 °F' });
  });
});

describe('the soak', () => {
  const NO_SOAK = { ...STEPS, phases: STEPS.phases.slice(1) };

  it('holds its length, or null for none', () => {
    expect(steps().soakS).toBe(60);
    expect(toDraft(NO_SOAK, 'c')).toMatchObject({ soakS: null, soakFan: '30' });
    expect(toDraft(NO_SOAK, 'c').steps.map((s) => s.name)).toEqual(['Heat on', 'Development']);
  });

  it('sets the soak to the length chosen', () => {
    const result = fromDraft({ ...steps(), soakS: 90 }, STEPS);
    if (!result.ok) throw new Error('expected a profile');
    expect(result.value.phases[0]?.next).toEqual({ on: 'time', afterS: 90 });
  });

  it('Off leaves the soak out, whatever its fan says', () => {
    const result = fromDraft({ ...steps(), soakS: null, soakFan: 'x' }, STEPS);
    expect(result).toEqual({ ok: true, value: NO_SOAK });
  });

  it('gives a profile without a soak back unchanged', () => {
    expect(fromDraft(toDraft(NO_SOAK, 'c'), NO_SOAK)).toEqual({ ok: true, value: NO_SOAK });
  });

  it('comes back as a fixed 0 % soak with the fan you had', () => {
    const result = fromDraft({ ...toDraft(NO_SOAK, 'c'), soakS: 45, soakFan: '35' }, NO_SOAK);
    if (!result.ok) throw new Error('expected a profile');
    expect(result.value.phases[0]).toEqual({
      name: 'Soak',
      heat: { mode: 'fixed', pct: 0 },
      fanPct: 35,
      next: { on: 'time', afterS: 45 },
    });
  });

  it("needs the first step's backup after the soak", () => {
    expect(errorsOf({ ...steps(), soakS: 120 }, STEPS)).toEqual({});
    expect(errorsOf(withStep({ ...steps(), soakS: 120 }, 0, { backup: '2:00' }))).toEqual({
      'steps.0.backup': 'Must be after the soak',
    });
  });

  it('points a step problem at its cell without a soak', () => {
    const draft = withStep(toDraft(NO_SOAK, 'c'), 0, { heat: '120' });
    expect(errorsOf(draft, NO_SOAK)).toHaveProperty('steps.0.heat');
  });
});

describe('what the draft refuses', () => {
  it('names the cell with a half-typed number or time', () => {
    expect(errorsOf({ ...steps(), dropC: '2x' })).toMatchObject({ dropC: 'Enter a number' });
    expect(errorsOf({ ...steps(), devTime: '90' })).toMatchObject({
      devTime: 'Enter a time like 1:30',
    });
    expect(errorsOf(withStep(steps(), 0, { time: '' }))).toMatchObject({
      'steps.0.time': 'Enter a time like 1:30',
    });
  });

  it('needs names', () => {
    expect(errorsOf({ ...steps(), name: ' ' })).toMatchObject({ name: 'Enter a name' });
    expect(errorsOf(withStep(steps(), 0, { name: '' }))).toMatchObject({
      'steps.0.name': 'Enter a name',
    });
  });

  it('points a limit from the format at its cell', () => {
    expect(errorsOf({ ...steps(), dropC: '300' })).toHaveProperty('dropC');
    expect(errorsOf({ ...steps(), devTime: '0:10' })).toHaveProperty('devTime');
    expect(errorsOf(withStep(steps(), 0, { heat: '120' }))).toHaveProperty('steps.0.heat');
    expect(errorsOf(withStep(steps(), 0, { fan: '120' }))).toHaveProperty('steps.0.fan');
    expect(errorsOf({ ...steps(), soakFan: '120' })).toHaveProperty('soakFan');
    expect(errorsOf(withStep(steps(), 0, { endC: '210' }))).toHaveProperty('steps.0.endC');
  });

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

  it('refuses an upside-down RoR range', () => {
    const errors = errorsOf(withStep(steps(), 0, { rorMin: '20', rorMax: '10' }));
    expect(Object.keys(errors).some((key) => key.startsWith('steps.0'))).toBe(true);
  });

  it('refuses a curve that goes back in time, at that point', () => {
    const base = toDraft(CURVE, 'c');
    const points = base.points.map((p, i) => (i === 1 ? { ...p, time: '0:01' } : p));
    expect(errorsOf({ ...base, points }, CURVE)).not.toEqual({});
  });
});

describe('adding and removing', () => {
  it('adds a point before drop, halfway from the one before', () => {
    expect(addPoint(toDraft(CURVE, 'c')).points).toEqual([
      { time: '1:04', c: '92' },
      { time: '5:05', c: '150' },
      { time: '7:33', c: '174' },
      { time: '10:00', c: '197' },
    ]);
  });

  it('adds a step before the last, halfway up', () => {
    const added = addStep(steps());
    expect(added.steps.map((s) => s.name)).toEqual(['Heat on', 'New step', 'Development']);
    expect(added.steps[1]?.endC).toBe('171');
  });

  it('removes a step but never the last', () => {
    expect(removeStep(steps(), 0).steps.map((s) => s.name)).toEqual(['Development']);
    expect(removeStep(steps(), 1).steps).toHaveLength(2);
  });

  it('adds and removes curve points', () => {
    const base = toDraft(CURVE, 'c');
    expect(addPoint(base).points).toHaveLength(base.points.length + 1);
    expect(removePoint(base, 0).points).toHaveLength(base.points.length - 1);
  });
});
