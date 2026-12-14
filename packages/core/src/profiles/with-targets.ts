import { MILESTONE_CAP_MARGIN_C, type AutoProfile, type CurvePoint } from '@roastpilot/shared';
import {
  profileTargets,
  sameTargets,
  tenthC,
  turningPoint,
  type ProfileTargets,
} from './profile-targets';

/** `curve` with a point at `at`, unless one is at that second already. */
function withPointAt(curve: readonly CurvePoint[], at: CurvePoint): CurvePoint[] {
  if (curve.some((point) => point.tS === at.tS)) return [...curve];
  return [...curve, at].sort((a, b) => a.tS - b.tS);
}

/**
 * Where `point`, between the targets `from` and `to`, goes when they move to `newFrom` and `newTo`:
 * the same share of the way in time, and in temperature when it lies between theirs. A point outside
 * their temperatures (the turning point, below both charge and dry end) moves up or down with them
 * instead, each end counting by how near in time it is.
 */
function stretched(
  point: CurvePoint,
  [from, to]: readonly [CurvePoint, CurvePoint],
  [newFrom, newTo]: readonly [CurvePoint, CurvePoint],
): CurvePoint {
  const share = (point.tS - from.tS) / (to.tS - from.tS);
  const low = Math.min(from.c, to.c);
  const high = Math.max(from.c, to.c);
  const c =
    high > low && point.c >= low && point.c <= high
      ? newFrom.c + ((point.c - from.c) / (to.c - from.c)) * (newTo.c - newFrom.c)
      : point.c + (1 - share) * (newFrom.c - from.c) + share * (newTo.c - to.c);
  return { tS: Math.round(newFrom.tS + share * (newTo.tS - newFrom.tS)), c: tenthC(c) };
}

/**
 * The curve with its target points (charge, dry end, first crack, drop) moved to `targets` and every
 * point between two of them stretched to keep its share of the way. A dry-end or first-crack point
 * the curve lacks is put in first, read off the curve. A hand-set point that rounds onto the second
 * of the point before it gives way.
 */
function reshaped(
  curve: readonly CurvePoint[],
  was: ProfileTargets,
  targets: ProfileTargets,
): CurvePoint[] {
  const points = withPointAt(withPointAt(curve, was.dryEnd), was.firstCrack);
  const anchors = [
    0,
    points.findIndex((point) => point.tS === was.dryEnd.tS),
    points.findIndex((point) => point.tS === was.firstCrack.tS),
    points.length - 1,
  ];
  const moved: CurvePoint[] = [
    { tS: 0, c: targets.chargeC },
    targets.dryEnd,
    targets.firstCrack,
    { tS: targets.firstCrack.tS + targets.devTimeS, c: targets.dropC },
  ];
  const out: CurvePoint[] = [];
  points.forEach((point, i) => {
    const anchor = anchors.indexOf(i);
    const target = moved[anchor];
    if (target) {
      // A hand-set point squeezed onto this target's second gives way to it.
      while (out.length > 1 && (out.at(-1)?.tS ?? 0) >= target.tS) out.pop();
      out.push(target);
      return;
    }
    const k = anchors.findIndex((a, j) => a < i && i < (anchors[j + 1] ?? -1));
    const [from, to] = [points[anchors[k] ?? 0], points[anchors[k + 1] ?? 0]];
    const [newFrom, newTo] = [moved[k], moved[k + 1]];
    if (!from || !to || !newFrom || !newTo) return;
    const next = stretched(point, [from, to], [newFrom, newTo]);
    if ((out.at(-1)?.tS ?? -1) < next.tS) out.push(next);
  });
  return out;
}

/**
 * A curve profile moved to new targets (docs/spec/roast-control.md, Targets lead the curve): its
 * target points where they say and the hand-set points stretched between them; `chargeC`,
 * `dryEndC` and `devTimeS` set, and the cap drop + 3 °C once drop changes (a cap set otherwise is
 * kept until then). Phases and fan steps are never touched; the same targets give the same profile.
 * A profile whose dry end comes at or after its first crack starts over from the targets.
 */
export function withTargets(profile: AutoProfile, targets: ProfileTargets): AutoProfile {
  const was = profileTargets(profile);
  if (sameTargets(was, targets)) return profile;
  const curve =
    was.dryEnd.tS < was.firstCrack.tS
      ? reshaped(profile.curve, was, targets)
      : [
          { tS: 0, c: targets.chargeC },
          turningPoint(profile),
          targets.dryEnd,
          targets.firstCrack,
          { tS: targets.firstCrack.tS + targets.devTimeS, c: targets.dropC },
        ];
  return {
    ...profile,
    chargeC: targets.chargeC,
    dryEndC: targets.dryEnd.c,
    devTimeS: targets.devTimeS,
    capC: targets.dropC === was.dropC ? profile.capC : targets.dropC + MILESTONE_CAP_MARGIN_C,
    curve,
  };
}
