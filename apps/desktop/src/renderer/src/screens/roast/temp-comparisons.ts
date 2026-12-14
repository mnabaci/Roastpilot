import { diffToUnit, tempSymbol, type TemperatureUnit } from '@roastpilot/shared';
import { formatClock } from '@roastpilot/ui';
import type { GhostDelta } from './ghost';

/** One comparison under the temperature: what it is with, what shows, and what is heard. */
export interface TempComparison {
  source: 'plan' | 'ghost';
  /** What shows after the name: "+3 °C · +0:41", or "–" while there is nothing to compare. */
  value: string;
  /** The same as a sentence for screen readers: "3 °C above ghost, 0:41 ahead". */
  spoken: string;
}

/** A difference, whole in the unit shown: −4 °C is −7 °F, never +25; a real minus sign. */
function signed(deltaC: number, unit: TemperatureUnit): { shown: string; rounded: number } {
  const rounded = Math.round(diffToUnit(deltaC, unit)) || 0;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return { shown: `${sign}${String(Math.abs(rounded))} ${tempSymbol(unit)}`, rounded };
}

const said = (rounded: number, unit: TemperatureUnit, what: string, level: string) =>
  rounded === 0
    ? level
    : `${String(Math.abs(rounded))} ${tempSymbol(unit)} ${rounded > 0 ? 'above' : 'below'} ${what}`;

/**
 * How far BT is from the plan: "+1 °C", "0 °C"; "–" before the plan's turning point (no
 * `deltaC`), so the item keeps its place.
 */
export function planComparison(deltaC: number | undefined, unit: TemperatureUnit): TempComparison {
  if (deltaC === undefined)
    return { source: 'plan', value: '–', spoken: 'Plan: compared from its turning point' };
  const { shown, rounded } = signed(deltaC, unit);
  return { source: 'plan', value: shown, spoken: said(rounded, unit, 'plan', 'On plan') };
}

/**
 * How today compares with the ghost: the difference, then how far ahead (+) or behind (−) it
 * reached today's temperature: "+3 °C · +0:41", "−2 °C · −1:15", "0 °C · 0:00".
 */
export function ghostComparison(
  { deltaC, aheadS }: GhostDelta,
  unit: TemperatureUnit,
): TempComparison {
  const { shown, rounded } = signed(deltaC, unit);
  const temp = said(rounded, unit, 'ghost', 'Level with ghost');
  if (aheadS === undefined) return { source: 'ghost', value: shown, spoken: temp };
  const seconds = Math.round(aheadS);
  // Signed like the difference: + ahead of the ghost, − behind it.
  const clock = formatClock(Math.abs(seconds));
  const time = seconds === 0 ? clock : `${seconds > 0 ? '+' : '\u2212'}${clock}`;
  const spokenTime =
    seconds === 0 ? 'at the same time' : `${clock} ${seconds > 0 ? 'ahead' : 'behind'}`;
  return { source: 'ghost', value: `${shown} · ${time}`, spoken: `${temp}, ${spokenTime}` };
}
