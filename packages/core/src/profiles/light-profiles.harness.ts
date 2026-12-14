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
