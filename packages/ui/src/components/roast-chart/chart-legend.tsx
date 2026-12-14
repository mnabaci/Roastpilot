import type { TemperatureUnit } from '@roastpilot/shared';
import { cn } from '../../lib/utils';
import { LineSwatch } from '../LineSwatch';
import type { LineLayer } from './chart-layer';
import { formatLayerValue } from './value-at';

/**
 * Each layer's line sample and name; the outputs strip has its own, under the chart. With `valueOf`
 * (hovering, or now during a roast), each name is followed by that value, a dash where it has none.
 */
export function Legend({
  label,
  layers,
  valueOf,
  unit,
  className,
}: {
  label: string;
  layers: readonly LineLayer[];
  valueOf: ((layer: LineLayer) => number | undefined) | undefined;
  /** The unit the layers' values are already in. */
  unit: TemperatureUnit;
  className?: string;
}) {
  const ids = new Set(layers.map((l) => l.id));
  // A compared line goes after its own layer's value, not in an entry of its own.
  const merged = (l: LineLayer) => l.compareOf !== undefined && ids.has(l.compareOf);
  const comparedWith = new Map(layers.filter(merged).map((l) => [l.compareOf, l]));
  return (
    <ul
      aria-label={label}
      className={cn('flex flex-wrap gap-4 text-label text-ink-muted tabular-nums', className)}
    >
      {layers
        .filter((layer) => !merged(layer))
        .map((layer) => (
          <li key={layer.id} className="flex items-center gap-1.5">
            <LineSwatch
              tone={layer.tone}
              dashed={layer.dash !== undefined}
              thick={layer.width > 3}
            />
            {layer.label}
            {valueOf === undefined ? null : (
              <LegendValue layer={layer} value={valueOf(layer)} unit={unit} />
            )}
            {valueOf === undefined ? null : (
              <ComparedValue layer={comparedWith.get(layer.id)} valueOf={valueOf} unit={unit} />
            )}
          </li>
        ))}
    </ul>
  );
}

function LegendValue({
  layer,
  value: v,
  unit,
}: {
  layer: LineLayer;
  value: number | undefined;
  unit: TemperatureUnit;
}) {
  return (
    <span className="font-semibold text-ink">
      {v === undefined ? '–' : formatLayerValue(layer.axis, v, unit)}
    </span>
  );
}

/**
 * ` · compared 50%` (or the layer's own word: ` · ghost 172.0 °C`) after a layer's value, when
 * another roast's line is drawn with it; nothing where that line has no value then.
 */
function ComparedValue({
  layer,
  valueOf,
  unit,
}: {
  layer: LineLayer | undefined;
  valueOf: (layer: LineLayer) => number | undefined;
  unit: TemperatureUnit;
}) {
  const value = layer ? valueOf(layer) : undefined;
  if (!layer || value === undefined) return null;
  return (
    <>
      <span>· {layer.compareLabel ?? 'compared'}</span>
      <LegendValue layer={layer} value={value} unit={unit} />
    </>
  );
}

/** A one-line text alternative: the latest value of each layer. */
export function describeLayers(layers: readonly LineLayer[], unit: TemperatureUnit): string {
  const parts = layers.flatMap((layer) => {
    const v = layer.points.findLast((p) => p.v !== null)?.v ?? undefined;
    if (v === undefined) return [];
    const text = formatLayerValue(layer.axis, v, unit);
    return [`${layer.label} ${text}`];
  });
  return parts.length > 0 ? parts.join(', ') : 'No readings yet';
}
