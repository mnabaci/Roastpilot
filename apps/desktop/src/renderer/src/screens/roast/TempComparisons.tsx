import { LineSwatch } from '@roastpilot/ui';
import type { TempComparison } from './temp-comparisons';

/** Each source marked like its line on the chart: the dashed plan, the solid grey ghost. */
const SOURCES = {
  plan: { name: 'Plan', tone: 'target', dashed: true },
  ghost: { name: 'Ghost', tone: 'ghost', dashed: false },
} as const;

/**
 * Under the temperature, one compact comparison per source, side by side: plan first, then ghost
 * ("[┄] Plan +1 °C  [─] Ghost +3 °C · +0:41"). When both don't fit on one line the second
 * wraps whole to the next. Screen readers hear each as a sentence.
 */
export function TempComparisons({ items }: { items: readonly TempComparison[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-0.5">
      {items.map(({ source, value, spoken }) => {
        const { name, tone, dashed } = SOURCES[source];
        return (
          <li key={source} className="flex items-center gap-1.5 whitespace-nowrap">
            <LineSwatch tone={tone} dashed={dashed} />
            <span aria-hidden="true">{name}</span>
            <span aria-hidden="true" className="font-semibold text-ink tabular-nums">
              {value}
            </span>
            <span className="sr-only">{spoken}</span>
          </li>
        );
      })}
    </ul>
  );
}
