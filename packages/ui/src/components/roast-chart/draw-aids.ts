import { tempSymbol, type TemperatureUnit } from '@roastpilot/shared';
import type uPlot from 'uplot';
import type { ChartColors } from './chart-colors';
import { placeBandNames, type Box, type CanvasLine } from './band-labels';
import type {
  ChartAid,
  LevelLineLayer,
  NowLineLayer,
  PhaseBand,
  PhaseBandsLayer,
  ProjectionLayer,
  TimeSpanLayer,
} from './chart-layer';
import { plotPixelRatio } from './pixel-ratio';
import { nowLineSegments } from './now-line-gaps';

/** The projection and the now line are drawn faint, under the lines they belong to. */
const FAINT_ALPHA = 0.55;
const PROJECTION_DASH_PX = [4, 4];
const PROJECTION_WIDTH_PX = 2;
/** A band name's chip: the `label` line height, with this much room around the text. */
const BAND_LABEL_HEIGHT_PX = 18;
const BAND_LABEL_PAD_PX = 4;
/** How far a band's name keeps from the Charge line and the plot's right edge. */
const BAND_LABEL_INSET_PX = 8;

export const nowLines = (aids: readonly ChartAid[]): NowLineLayer[] =>
  aids.filter((aid): aid is NowLineLayer => aid.kind === 'now-line');
const projections = (aids: readonly ChartAid[]): ProjectionLayer[] =>
  aids.filter((aid): aid is ProjectionLayer => aid.kind === 'projection');
const timeSpans = (aids: readonly ChartAid[]): TimeSpanLayer[] =>
  aids.filter((aid): aid is TimeSpanLayer => aid.kind === 'time-span');
const bandLayers = (aids: readonly ChartAid[]): PhaseBandsLayer[] =>
  aids.filter((aid): aid is PhaseBandsLayer => aid.kind === 'phase-bands');
const levelLines = (aids: readonly ChartAid[]): LevelLineLayer[] =>
  aids.filter((aid): aid is LevelLineLayer => aid.kind === 'level-line');

interface BandBox {
  band: PhaseBand;
  /** Its fill: `band-low`, `band-mid`, `band-high`, coolest first. */
  fill: string;
  /** Canvas y of the band's top and bottom edges. */
  top: number;
  bottom: number;
}

/** Each band's place on the canvas, clipped to the plot; bands off the axis are left out. */
function bandBoxes(u: uPlot, aids: readonly ChartAid[], colors: ChartColors): BandBox[] {
  const { bbox } = u;
  const { min, max } = u.scales.temperature ?? {};
  if (min === undefined || max === undefined) return [];
  const y = (c: number) => u.valToPos(Math.min(max, Math.max(min, c)), 'temperature', true);
  return bandLayers(aids).flatMap((layer) =>
    layer.bands.flatMap((band, i) => {
      const bottom = Math.min(bbox.top + bbox.height, y(band.fromC ?? min));
      const top = Math.max(bbox.top, y(band.toC ?? max));
      const fill = colors.bands[Math.min(i, colors.bands.length - 1)] ?? colors.surface;
      return bottom > top ? [{ band, fill, top, bottom }] : [];
    }),
  );
}

/** Phase bands: full-width fills behind everything, grid included. */
export function drawPhaseBands(u: uPlot, aids: readonly ChartAid[], colors: ChartColors): void {
  const { ctx, bbox } = u;
  ctx.save();
  for (const box of bandBoxes(u, aids, colors)) {
    ctx.fillStyle = box.fill;
    ctx.fillRect(bbox.left, box.top, bbox.width, box.bottom - box.top);
  }
  ctx.restore();
}

/** Every line drawn on the plot as canvas points: the curves, the projection and the now line. */
function canvasLines(u: uPlot, aids: readonly ChartAid[]): CanvasLine[] {
  const xs = Array.from(u.data[0], (t) => u.valToPos(t, 'x', true));
  const curves = u.series.slice(1).flatMap((series, k) => {
    const values = u.data[k + 1];
    const scale = series.scale;
    if (!values || scale === undefined) return [];
    const line: CanvasLine = xs.flatMap((x, j) => {
      const v = values[j];
      // undefined: another line's time, joined across; null: a break.
      if (v === undefined) return [];
      return [v === null ? null : { x, y: u.valToPos(v, scale, true) }];
    });
    return [line];
  });
  const ahead = projections(aids).map((layer) =>
    layer.points.map((p) =>
      p.v === null ? null : { x: u.valToPos(p.t, 'x', true), y: u.valToPos(p.v, layer.axis, true) },
    ),
  );
  const now = nowLines(aids).map((line) => {
    const x = u.valToPos(line.t, 'x', true);
    return [
      { x, y: u.bbox.top },
      { x, y: u.bbox.top + u.bbox.height },
    ];
  });
  return [...curves, ...ahead, ...now];
}

/**
 * Each band's name, once, inside its own band (`placeBandNames`): just right of the Charge line
 * when it is in view, else at the plot's right edge, else just right of another marker's line; on
 * a `surface` chip, so the grid never cuts through it and the name keeps its 4.5:1 on every band.
 * A band with no free spot has no name.
 */
export function drawBandLabels(
  u: uPlot,
  aids: readonly ChartAid[],
  markers: { labels: readonly Box[]; lines: readonly Box[] },
  colors: ChartColors,
): void {
  const boxes = bandBoxes(u, aids, colors);
  if (boxes.length === 0) return;
  const { ctx, bbox } = u;
  const ratio = plotPixelRatio(u);
  const inset = BAND_LABEL_INSET_PX * ratio;
  const pad = BAND_LABEL_PAD_PX * ratio;
  const charge = u.valToPos(0, 'x', true);
  const left = (charge > bbox.left && charge < bbox.left + bbox.width ? charge : bbox.left) + inset;
  const right = bbox.left + bbox.width - inset;
  ctx.save();
  ctx.font = `500 ${String(13 * ratio)}px ${colors.font}`;
  ctx.textBaseline = 'middle';
  const spots = placeBandNames(
    boxes.map((box) => ({
      top: box.top,
      bottom: box.bottom,
      width: ctx.measureText(box.band.label).width + 2 * pad,
    })),
    {
      lefts: (width) =>
        [left, right - width, ...markers.lines.map((line) => line.right + inset)].filter(
          (x) => x >= bbox.left && x + width <= right,
        ),
      height: BAND_LABEL_HEIGHT_PX * ratio,
      pad,
      lines: canvasLines(u, aids),
      taken: [...markers.labels, ...markers.lines],
    },
  );
  boxes.forEach((box, i) => {
    const spot = spots[i];
    if (!spot) return;
    ctx.fillStyle = colors.surface;
    ctx.fillRect(spot.left, spot.top, spot.right - spot.left, spot.bottom - spot.top);
    ctx.fillStyle = colors.axis;
    ctx.fillText(box.band.label, spot.left + pad, (spot.top + spot.bottom) / 2);
  });
  ctx.restore();
}

/** The hottest point an aid draws on the temperature axis (a projection, a level line), in the unit shown. */
export function aidsTop(aids: readonly ChartAid[]): number | undefined {
  const values = [
    ...projections(aids)
      .filter((layer) => layer.axis === 'temperature')
      .flatMap((layer) => layer.points.flatMap((p) => (p.v === null ? [] : [p.v]))),
    ...levelLines(aids).map((line) => line.c),
  ];
  return values.length === 0 ? undefined : Math.max(...values);
}

/** Projections: a faint dashed straight line in the colour of the line it continues. */
export function drawProjections(u: uPlot, aids: readonly ChartAid[], colors: ChartColors): void {
  const { ctx } = u;
  const ratio = plotPixelRatio(u);
  ctx.save();
  ctx.globalAlpha = FAINT_ALPHA;
  ctx.lineWidth = PROJECTION_WIDTH_PX * ratio;
  ctx.setLineDash(PROJECTION_DASH_PX.map((px) => px * ratio));
  ctx.lineCap = 'round';
  for (const layer of projections(aids)) {
    if (layer.points.length < 2) continue;
    ctx.strokeStyle = colors.tone[layer.tone];
    ctx.beginPath();
    layer.points.forEach((point, i) => {
      if (point.v === null) return;
      const x = u.valToPos(point.t, 'x', true);
      const y = u.valToPos(point.v, layer.axis, true);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  ctx.restore();
}

/** Room kept between the now line and a marker label it breaks under. */
const LABEL_ROOM = 2;

/**
 * The now line: 1px solid `ink-muted`, faint, from the plot's top to its bottom, broken under the
 * marker labels it would cross.
 */
export function drawNowLines(
  u: uPlot,
  aids: readonly ChartAid[],
  colors: ChartColors,
  labels: readonly Box[] = [],
): void {
  const { ctx, bbox } = u;
  const ratio = plotPixelRatio(u);
  ctx.save();
  ctx.globalAlpha = FAINT_ALPHA;
  ctx.strokeStyle = colors.axis;
  ctx.lineWidth = ratio;
  for (const line of nowLines(aids)) {
    const x = u.valToPos(line.t, 'x', true);
    if (x < bbox.left || x > bbox.left + bbox.width) continue;
    ctx.beginPath();
    for (const [from, to] of nowLineSegments(
      x,
      bbox.top,
      bbox.top + bbox.height,
      labels,
      LABEL_ROOM * ratio,
    )) {
      ctx.moveTo(x, from);
      ctx.lineTo(x, to);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A span's left and right edges on the canvas, in time order, clipped to the plot. */
export function spanPixels(
  span: Pick<TimeSpanLayer, 'fromS' | 'toS'>,
  toX: (t: number) => number,
  left: number,
  right: number,
): { from: number; to: number } {
  const clip = (t: number) => Math.min(right, Math.max(left, toX(t)));
  return {
    from: clip(Math.min(span.fromS, span.toS)),
    to: clip(Math.max(span.fromS, span.toS)),
  };
}

/** A picked-out stretch's fill, and its edges a little stronger, so a short one still shows. */
const SPAN_FILL_ALPHA = 0.08;
const SPAN_EDGE_ALPHA = 0.4;

/**
 * Picked-out stretches of time: a faint full-height fill behind the grid and lines, edged by thin
 * lines; a moment is the edge alone. Clipped to the plot.
 */
export function drawTimeSpans(u: uPlot, aids: readonly ChartAid[], colors: ChartColors): void {
  const spans = timeSpans(aids);
  if (spans.length === 0) return;
  const { ctx, bbox } = u;
  const ratio = plotPixelRatio(u);
  const toX = (t: number) => u.valToPos(t, 'x', true);
  ctx.save();
  ctx.fillStyle = colors.highlight;
  ctx.strokeStyle = colors.highlight;
  ctx.lineWidth = ratio;
  for (const span of spans) {
    const { from, to } = spanPixels(span, toX, bbox.left, bbox.left + bbox.width);
    if (to > from) {
      ctx.globalAlpha = SPAN_FILL_ALPHA;
      ctx.fillRect(from, bbox.top, to - from, bbox.height);
    }
    ctx.globalAlpha = SPAN_EDGE_ALPHA;
    ctx.beginPath();
    for (const edge of to > from ? [from, to] : [from]) {
      ctx.moveTo(edge, bbox.top);
      ctx.lineTo(edge, bbox.top + bbox.height);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A level line's dashes, and how far its name keeps from the plot's right edge and above the line. */
const LEVEL_DASH_PX = [4, 4];
const LEVEL_LABEL_INSET_PX = 8;
const LEVEL_LABEL_GAP_PX = 4;

/**
 * Level lines: 1px `ink-muted`, faint, dashed 4 4, across the plot; each named with its value in
 * the unit shown ("Cap 200 °C"), `label` type at full strength, right-aligned at the plot's right
 * edge just above the line. A line off the temperature axis is left out.
 */
export function drawLevelLines(
  u: uPlot,
  aids: readonly ChartAid[],
  colors: ChartColors,
  unit: TemperatureUnit,
): void {
  const lines = levelLines(aids);
  if (lines.length === 0) return;
  const { ctx, bbox } = u;
  const ratio = plotPixelRatio(u);
  const right = bbox.left + bbox.width;
  ctx.save();
  ctx.lineWidth = ratio;
  ctx.strokeStyle = colors.axis;
  ctx.fillStyle = colors.axis;
  ctx.font = `500 ${String(13 * ratio)}px ${colors.font}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  for (const line of lines) {
    const y = u.valToPos(line.c, 'temperature', true);
    if (y < bbox.top || y > bbox.top + bbox.height) continue;
    ctx.globalAlpha = FAINT_ALPHA;
    ctx.setLineDash(LEVEL_DASH_PX.map((px) => px * ratio));
    ctx.beginPath();
    ctx.moveTo(bbox.left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillText(
      `${line.label} ${String(Math.round(line.c))} ${tempSymbol(unit)}`,
      right - LEVEL_LABEL_INSET_PX * ratio,
      y - LEVEL_LABEL_GAP_PX * ratio,
    );
  }
  ctx.restore();
}
