import type uPlot from 'uplot';
import { TICK_HOVER_PX } from './marker-ticks';

/**
 * One vertical hover line across the chart and the strip, reporting the time under it and how
 * many seconds a few px either side span (how near a marker's tick the pointer is).
 */
export function hoverCursor(onHover: (t: number | undefined, slackS: number) => void): Pick<
  uPlot.Options,
  'cursor'
> & {
  hooks: { setCursor: uPlot.Hooks.Defs['setCursor'][] };
} {
  return {
    cursor: {
      x: true,
      y: false,
      points: { show: false },
      drag: { x: false, y: false, setScale: false },
      sync: { key: 'roast-chart' },
    },
    hooks: {
      setCursor: [
        (u) => {
          const left = u.cursor.left ?? -1;
          if (left < 0) {
            onHover(undefined, 0);
            return;
          }
          const t = u.posToVal(left, 'x');
          onHover(t, Math.abs(u.posToVal(left + TICK_HOVER_PX, 'x') - t));
        },
      ],
    },
  };
}
