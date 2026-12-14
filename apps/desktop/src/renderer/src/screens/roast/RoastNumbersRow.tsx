import { diffNumber, rorSymbol, tempNumber, tempSymbol } from '@roastpilot/shared';
import { formatClock, formatNumber, StatCard } from '@roastpilot/ui';
import { useTemperatureUnit } from '../../features/use-temperature-unit';
import type { RoastNumbers } from './roast-numbers';
import { TempComparisons } from './TempComparisons';
import type { TempComparison } from './temp-comparisons';

// A time that isn't a finite number shows a dash, never NaN:NaN.
const clock = (s: number | undefined) =>
  s === undefined || !Number.isFinite(s) ? undefined : formatClock(s);

/**
 * The temperature, with ET on its label row on a roaster that has one, and under it how it
 * compares with the plan and the ghost, or else its line.
 */
function TemperatureCard({
  bt,
  et,
  tempName,
  etShort,
  tempLine,
  comparisons,
}: {
  bt: number | undefined;
  et: number | undefined;
  tempName: string;
  etShort: string | undefined;
  tempLine: string | undefined;
  comparisons: readonly TempComparison[];
}) {
  const unit = useTemperatureUnit();
  const context = comparisons.length > 0 ? <TempComparisons items={comparisons} /> : tempLine;
  return (
    <StatCard
      label={tempName}
      value={bt === undefined ? undefined : tempNumber(bt, unit, 1)}
      unit={tempSymbol(unit)}
      tone="heat"
      {...(context ? { context } : {})}
      {...(etShort
        ? {
            secondary: {
              label: etShort,
              value: et === undefined ? undefined : tempNumber(et, unit, 1),
              // No unit: the big number beside it says it, and the card stays narrow enough.
              tone: 'env' as const,
            },
          }
        : {})}
    />
  );
}

/** Temperature (with ET beside it where there is one), RoR, time (in preheat, then since charge) and development: numbers first (docs/spec/manual-mode.md). */
export function RoastNumbersRow({
  numbers,
  tempName,
  etShort,
  tempLine,
  comparisons,
  rorLine,
}: {
  numbers: RoastNumbers;
  /** The connected roaster's name for its temperature. */
  tempName: string;
  /** Its short name for ET, on a roaster with an ET probe: shown beside the temperature. */
  etShort?: string | undefined;
  /** The temperature's line when it compares with nothing: in Auto preheat, the charge temperature. */
  tempLine?: string | undefined;
  /** Mid-roast, how today compares with the plan (in Auto) and the ghost you picked. */
  comparisons: readonly TempComparison[];
  /** The RoR the running Auto step aims for. */
  rorLine?: string | undefined;
}) {
  const unit = useTemperatureUnit();
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <TemperatureCard
        bt={numbers.bt}
        et={numbers.et}
        tempName={tempName}
        etShort={etShort}
        tempLine={tempLine}
        comparisons={comparisons}
      />
      <StatCard
        label="RoR"
        // A rate: × 1.8 in °F, never + 32.
        value={numbers.ror === undefined ? undefined : diffNumber(numbers.ror, unit, 1)}
        unit={rorSymbol(unit)}
        tone="air"
        // Every card has its line under the value: the aim in Auto, else what the rate is over.
        context={rorLine ?? 'Last 30 s'}
      />
      <StatCard
        label="Time"
        value={clock(numbers.elapsedS ?? numbers.preheatS)}
        context={
          numbers.elapsedS === undefined && numbers.preheatS !== undefined
            ? 'In preheat'
            : 'Since charge'
        }
      />
      <StatCard
        label="Development"
        value={clock(numbers.developmentS)}
        context={
          numbers.developmentPct === undefined
            ? 'After first crack'
            : `${formatNumber(numbers.developmentPct, 0)} % of the roast`
        }
      />
    </div>
  );
}
