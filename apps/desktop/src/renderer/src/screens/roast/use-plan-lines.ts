import { formatPlainTemp } from '@roastpilot/shared';
import { useTemperatureUnit } from '../../features/use-temperature-unit';
import { activeRoaster } from '../../stores/roasters-store';
import { useAuto, useRoast, useRoasters } from '../../stores/use-stores';
import { planDeltaC, rorAimLine } from './plan-lines';
import { planComparison, type TempComparison } from './temp-comparisons';
import { useActiveProfile, useRunningPlan } from './use-active-profile';

/**
 * In Auto: the charge temperature in preheat; mid-roast, how far BT is from the plan (a dash
 * before its turning point), and the RoR the phase aims for, for the big numbers (docs/spec/ui.md,
 * Big numbers). Nothing in a manual roast.
 */
export function usePlanLines(
  bt: number | undefined,
  elapsedS: number | undefined,
): { temp?: string; ror?: string; plan?: TempComparison } {
  const auto = useAuto((s) => s.status);
  const unit = useTemperatureUnit();
  const roast = useRoast((s) => s.roast);
  const plan = useRunningPlan();
  const profile = useActiveProfile()?.profile;
  const curveFollow = activeRoaster(useRoasters((s) => s.roasters))?.tuning.curveFollow;
  const roasting = roast.phase === 'roasting' || roast.phase === 'development';
  // In preheat, where Auto takes the drum: the charge temperature, under the temperature.
  if (auto.enabled && roast.phase === 'preheat' && profile)
    return { temp: `Charge at ${formatPlainTemp(profile.chargeC, unit)}` };
  if (!auto.enabled || !roasting) return {};
  // A dash until the plan's turning point, or with no reading: the item keeps its place.
  const planned = plan
    ? planComparison(
        bt === undefined || elapsedS === undefined ? undefined : planDeltaC(plan, elapsedS, bt),
        unit,
      )
    : undefined;
  // A stopped Auto aims for nothing.
  const ror =
    profile && auto.stopReason === null
      ? rorAimLine(profile, {
          phaseName: auto.phaseName,
          firstCracked: roast.firstCrackAtMs !== null,
          elapsedS,
          btC: bt,
          curveFollow,
          unit,
        })
      : undefined;
  return { ...(planned ? { plan: planned } : {}), ...(ror ? { ror } : {}) };
}
