import { plannedDropS } from '@roastpilot/core';
import type { ProfileEntry } from '@roastpilot/shared';
import { cn, CollapsibleCard, RoastChart } from '@roastpilot/ui';
import { useMemo, useState, type ReactNode } from 'react';
import { useRecordCards } from '../../features/use-record-cards';
import { PAGE_WIDTH } from '../../lib/page-width';
import { useSettings } from '../../stores/use-stores';
import { useProfileLocked } from '../roast/use-active-profile';
import { CurvePointsTable } from './CurvePointsTable';
import { keepDevelopmentRise, rorRiseLine } from './development-draft';
import { movePoint } from './draft-edits';
import { ProfileHeader } from './ProfileHeader';
import { isStepProfile, stepName, type DraftErrors, type ProfileDraft } from './profile-draft';
import { profilePreview } from './profile-preview';
import { StepsTable } from './StepsTable';
import { linkDryEnd, settleTargets, targetPointIndexes, targetsSummary } from './target-draft';
import { TargetFields } from './TargetFields';
import { useProfileDraft } from './use-profile-draft';

const hasError = (errors: DraftErrors, keys: (key: string) => boolean): boolean =>
  Object.keys(errors).some(keys);

const TARGET_KEYS = new Set([
  'chargeC',
  'dryEndTime',
  'dryEndC',
  'firstCrackTime',
  'firstCrackC',
  'devTime',
  'dropC',
  'batchG',
]);

/**
 * One profile, as every record page (docs/spec/ui.md, Read and edit, Profiles screen): its header,
 * then its parts as cards: Targets, which lead the curve; the preview right under them so what you
 * shape stays in view; then its steps (and curve points). Edit works in place; which cards are open
 * is a setting.
 */
export function ProfileEditor({
  entry,
  onSelect,
}: {
  entry: ProfileEntry;
  onSelect: (id: string) => void;
}) {
  const state = useProfileDraft(entry);
  const { draft, errors, valid, change, limit } = state;
  const active = useSettings((s) => s.settings.autoProfile) === entry.profile.id;
  const locked = useProfileLocked();
  // Opens to read; Edit makes it a form (docs/spec/ui.md, Read and edit). An unsaved edit kept
  // from before opens as the form, so it shows.
  const [editing, setEditing] = useState(state.edited && !entry.builtIn);
  const readOnly = entry.builtIn || !editing;
  const steps = isStepProfile(entry.profile);
  // While a cell has a problem the chart keeps the last profile that worked.
  const [shown, setShown] = useState(valid ?? entry.profile);
  if (valid && valid !== shown) setShown(valid);
  const preview = useMemo(() => profilePreview(shown), [shown]);
  // Bands behind the lines; a new array only when the preview changes, so the chart isn't redrawn.
  const layers = useMemo(() => [...preview.aids, ...preview.layers], [preview]);
  const totalS = plannedDropS(shown);
  // Targets lead (docs/spec/roast-control.md): dry end is one value with the step that ends there,
  // Drop moves with Development so its RoR is kept, and a curve profile's points follow the targets.
  const edit = (next: ProfileDraft) => {
    const linked = keepDevelopmentRise(draft, linkDryEnd(draft, next), steps);
    change(steps ? linked : settleTargets(linked, entry.profile, limit));
  };
  const rorRise = useMemo(() => rorRiseLine(shown, draft.unit), [shown, draft.unit]);
  const targetPoints = targetPointIndexes(draft);
  // Only hand-set points drag: dry end, first crack and drop move with the Targets card.
  const handSet = draft.points.flatMap((_, i) => (targetPoints.has(i) ? [] : [i]));
  const curveDrag =
    valid && !readOnly && !steps
      ? {
          points: handSet.flatMap((i) => {
            const point = valid.curve[i + 1];
            return point ? [{ t: point.tS, v: point.c }] : [];
          }),
          onMove: (k: number, to: { t: number; v: number }) => {
            const index = handSet[k];
            if (index !== undefined) edit(movePoint(draft, valid, index, to));
          },
        }
      : undefined;
  // Fine-tune curve stays folded on Edit: the Targets card is where a curve is shaped.
  const cards = useRecordCards(!readOnly, ['profile.values', 'profile.steps']);
  const card = (key: string, title: string, summary: string, problem: boolean, body: ReactNode) => (
    <CollapsibleCard
      title={title}
      summary={summary}
      open={cards.isOpen(key, problem)}
      onOpenChange={(open) => {
        cards.setOpen(key, open);
      }}
    >
      {body}
    </CollapsibleCard>
  );
  const stepsCard = card(
    'profile.steps',
    'Steps',
    draft.steps.map((step, i) => stepName(step, i)).join(' · '),
    hasError(errors, (k) => k.startsWith('steps.') || k.startsWith('soak')),
    <StepsTable draft={draft} errors={errors} steps={steps} readOnly={readOnly} onChange={edit} />,
  );
  return (
    <div className={cn('flex min-w-0 flex-1 flex-col gap-4', PAGE_WIDTH)}>
      <ProfileHeader
        entry={entry}
        state={state}
        active={active}
        locked={locked}
        editing={!readOnly}
        onEditingChange={setEditing}
        onSelect={onSelect}
      />
      {card(
        'profile.values',
        'Targets',
        targetsSummary(draft, totalS),
        hasError(errors, (k) => TARGET_KEYS.has(k)),
        <TargetFields
          draft={draft}
          errors={errors}
          steps={steps}
          totalS={totalS}
          devS={shown.devTimeS}
          rorRise={rorRise}
          readOnly={readOnly}
          onChange={(part) => {
            edit({ ...draft, ...part });
          }}
        />,
      )}
      <RoastChart
        title="Preview"
        height={200}
        layers={layers}
        markers={preview.markers}
        drag={curveDrag}
        temperatureUnit={draft.unit}
      />
      {steps ? (
        stepsCard
      ) : (
        // Steps and Fine-tune curve side by side, Steps the wider; stacked in a narrower window.
        <div className="grid items-start gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">{stepsCard}</div>
          {card(
            'profile.curve',
            'Fine-tune curve',
            `${String(draft.points.length)} points`,
            hasError(errors, (k) => k.startsWith('points.')),
            <CurvePointsTable
              draft={draft}
              errors={errors}
              locked={targetPoints}
              readOnly={readOnly}
              onChange={edit}
            />,
          )}
        </div>
      )}
    </div>
  );
}
