import type uPlot from 'uplot';
import { formatClock } from '../../lib/format';
import type { ChartColors } from './chart-colors';
import type { ChartMarker } from './chart-layer';
import { plotPixelRatio } from './pixel-ratio';

/** How tall a tick stands down from the plot's top edge, and how wide it is, in CSS px. */
const TICK_HEIGHT = 12;
const TICK_WIDTH = 3;
/** How near, in CSS px, the pointer must be to a tick for the hover readout to name it. */
export const TICK_HOVER_PX = 8;

/** Another roast's moment (the ghost's): a tick, not a labelled line. */
export const isTick = (marker: ChartMarker): boolean => marker.tone === 'ghost';

/** The tick nearest the hovered time, within `slackS` of it. */
export function tickNear(
  markers: readonly ChartMarker[],
  t: number | undefined,
  slackS: number,
): ChartMarker | undefined {
  if (t === undefined) return undefined;
  return markers
    .filter((m) => isTick(m) && Math.abs(m.t - t) <= slackS)
    .sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
}

/** The ticks for screen readers: "Ghost dry end 5:02, Ghost FC 9:24", or nothing. */
export function describeTicks(markers: readonly ChartMarker[]): string {
  return markers
    .filter(isTick)
    .map((m) => `${m.label} ${formatClock(m.t)}`)
    .join(', ');
}

/**
 * Short solid ticks hanging from the plot's top edge, without labels, in the axis text's colour:
 * the ghost's own grey is too faint to find at a glance mid-roast.
 */
export function drawTicks(u: uPlot, markers: readonly ChartMarker[], colors: ChartColors): void {
  const ticks = markers.filter(isTick);
  if (ticks.length === 0) return;
  const { ctx, bbox } = u;
  const ratio = plotPixelRatio(u);
  ctx.save();
  ctx.lineWidth = TICK_WIDTH * ratio;
  ctx.setLineDash([]);
  for (const marker of ticks) {
    const x = u.valToPos(marker.t, 'x', true);
    if (x < bbox.left || x > bbox.left + bbox.width) continue;
    ctx.strokeStyle = colors.axis;
    ctx.beginPath();
    ctx.moveTo(x, bbox.top);
    ctx.lineTo(x, bbox.top + TICK_HEIGHT * ratio);
    ctx.stroke();
  }
  ctx.restore();
}
