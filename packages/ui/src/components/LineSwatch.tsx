import { cn } from '../lib/utils';
import type { LineLayer } from './roast-chart/chart-layer';

export interface LineSwatchProps {
  /** The line's colour, as the chart draws it. */
  tone: LineLayer['tone'];
  /** A dashed line, such as the plan. */
  dashed?: boolean;
  /** The live line's heavier stroke (wider than 3px on the chart). */
  thick?: boolean;
  className?: string;
}

const SOLID: Record<LineLayer['tone'], string> = {
  heat: 'bg-heat',
  air: 'bg-air',
  env: 'bg-env',
  neutral: 'bg-ink-muted',
  target: 'bg-target',
  ghost: 'bg-ghost',
};

const DASHED: Record<LineLayer['tone'], string> = {
  heat: 'border-heat',
  air: 'border-air',
  env: 'border-env',
  neutral: 'border-ink-muted',
  target: 'border-target',
  ghost: 'border-ghost',
};

/**
 * A short sample of a chart line (design system: LineSwatch): what the RoastChart legend shows
 * before each name, and what marks a value that belongs to a line, such as the temperature card's
 * plan and ghost. Decoration only: hidden from screen readers.
 */
export function LineSwatch({ tone, dashed = false, thick = false, className }: LineSwatchProps) {
  return (
    <span
      aria-hidden="true"
      data-line={dashed ? 'dashed' : 'solid'}
      className={cn(
        'w-4.5 shrink-0',
        dashed ? 'border-t-2 border-dashed' : thick ? 'h-0.75' : 'h-0.5',
        dashed ? DASHED[tone] : SOLID[tone],
        className,
      )}
    />
  );
}
