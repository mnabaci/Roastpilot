import { plannedCurve, profileTargets, smoothCurve, timeAtC, turningPoint } from '@roastpilot/core';
import type { AutoProfile, CurvePoint, ProfilePhase } from '@roastpilot/shared';
import type { ChartAid, ChartMarker, ChartPoint, LineLayer } from '@roastpilot/ui';
import { PLAN_STEP_S } from '../roast/roast-chart-data';

/** The moment each phase is planned to end. */
function phaseEnd(phase: ProfilePhase, startS: number, curve: readonly CurvePoint[]): number {
  if (phase.next.on === 'time') return startS + phase.next.afterS;
  if (phase.heat.mode === 'target') return startS + phase.heat.durationS;
  if (phase.next.on === 'bt') return timeAtC(curve, phase.next.c) ?? phase.next.backupS;
  return curve.at(-1)?.tS ?? startS;
}

const heatPct = (phase: ProfilePhase) => phase.heat.pct;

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
 * dry end, first crack, drop), and the BT cap as a thin dashed line named in the legend. No phase
 * bands: in a chart this small the five markers already show the phases.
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
      // Named in the legend, its value on hover: never a label over the Drop marker.
      {
        id: 'cap',
        label: 'Cap',
        axis: 'temperature',
        tone: 'neutral',
        width: 1,
        dash: [2, 4],
        points: [
          { t: 0, v: profile.capC },
          { t: dropS, v: profile.capC },
        ],
      },
      output('heater', 'Heater', 'heat', heater),
      output('fan', 'Fan', 'air', fan),
    ],
    aids: [],
    markers: [
      marker('charge', 'Charge', 0),
      marker('turning-point', 'TP', turningPoint(profile).tS),
      marker('dry-end', 'Dry end', dryEnd.tS),
      marker('first-crack', 'First crack', firstCrack.tS),
      marker('drop', 'Drop', dropS),
    ],
  };
}
