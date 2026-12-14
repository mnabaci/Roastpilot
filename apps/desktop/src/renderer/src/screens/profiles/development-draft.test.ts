import { describe, expect, it } from 'vitest';
import { LIGHT_CURVE, STEPS } from '../../test/profiles';
import { keepDevelopmentRise, rorRiseLine } from './development-draft';
import { unitReader } from '../../lib/unit-reader';
import { toDraft, type ProfileDraft } from './profile-draft';

/** Types `text` into Development one key at a time, as the field does, after clearing it. */
function typeDevelopment(draft: ProfileDraft, text: string, steps = false): ProfileDraft {
  const typed = Array.from({ length: text.length + 1 }, (_, i) => text.slice(0, i));
  return typed.reduce(
    (before, devTime) => keepDevelopmentRise(before, { ...before, devTime }, steps),
    draft,
  );
}

describe('keepDevelopmentRise', () => {
  it('moves Drop with Development so the stretch keeps its RoR: Light · Curve 1:45 → 0:35', () => {
    expect(typeDevelopment(toDraft(LIGHT_CURVE, 'c'), '0:35').dropC).toBe('192.3');
    expect(typeDevelopment(toDraft(LIGHT_CURVE, 'c'), '0:40').dropC).toBe('192.7');
    expect(typeDevelopment(toDraft(LIGHT_CURVE, 'c'), '2:30').dropC).toBe('200');
  });

  it('goes back to the saved drop when Development goes back', () => {
    const shorter = typeDevelopment(toDraft(LIGHT_CURVE, 'c'), '0:35');
    expect(typeDevelopment(shorter, '1:45').dropC).toBe('197');
  });

  it('leaves Drop alone when Drop is the cell edited, and measures from there next time', () => {
    const shorter = typeDevelopment(toDraft(LIGHT_CURVE, 'c'), '0:35');
    const dropped = keepDevelopmentRise(shorter, { ...shorter, dropC: '197' }, false);
    expect(dropped.dropC).toBe('197');
    // 7 °C over 0:35, kept over 1:10.
    expect(typeDevelopment(dropped, '1:10').dropC).toBe('204');
  });

  it("on a step profile, measures from its last step's end, where first crack is", () => {
    // Development ends at 191 °C; drop 197 °C over 1:30, kept over 0:45.
    expect(typeDevelopment(toDraft(STEPS, 'c'), '0:45', true).dropC).toBe('194');
  });

  it('keeps Drop when the stretch has no rise', () => {
    const flat = { ...toDraft(LIGHT_CURVE, 'c'), firstCrackC: '197' };
    expect(typeDevelopment(flat, '0:35').dropC).toBe('197');
  });

  it('in °F, works in °C and reads back exactly', () => {
    const shorter = typeDevelopment(toDraft(LIGHT_CURVE, 'f'), '0:35');
    expect(shorter.dropC).toBe('378');
    expect(unitReader('f', shorter.exact).temp('dropC', shorter.dropC)).toBe(192.3);
  });
});

describe('rorRiseLine', () => {
  const shorter = {
    ...LIGHT_CURVE,
    devTimeS: 35,
    curve: [...LIGHT_CURVE.curve.slice(0, -1), { tS: 593, c: 197 }],
  };

  it('says nothing while RoR falls after first crack', () => {
    expect(rorRiseLine(LIGHT_CURVE, 'c')).toBeUndefined();
  });

  it('says how far RoR rises after first crack, in whole degrees a minute', () => {
    expect(rorRiseLine(shorter, 'c')).toBe(
      'RoR rises after first crack (12 °C/min, up from 7) · lower Drop or lengthen Development',
    );
    expect(rorRiseLine(shorter, 'f')).toBe(
      'RoR rises after first crack (22 °F/min, up from 13) · lower Drop or lengthen Development',
    );
  });
});
