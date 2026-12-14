import { tempSymbol } from '@roastpilot/shared';
import { Button, formatClock, NumberField } from '@roastpilot/ui';
import { Plus, X } from 'lucide-react';
import { addPoint, removePoint } from './draft-edits';
import type { DraftErrors, ProfileDraft } from './profile-draft';

/**
 * The points a curve profile follows, in the Fine-tune curve card; the first is always charge temp
 * at 0:00. Points the targets set (`locked`) show as text with "Set in Targets", so each value has
 * one place to change it.
 */
export function CurvePointsTable({
  draft,
  errors,
  locked,
  readOnly,
  onChange,
}: {
  draft: ProfileDraft;
  errors: DraftErrors;
  /** Indexes of the points after charge that are targets. */
  locked: ReadonlySet<number>;
  readOnly: boolean;
  onChange: (next: ProfileDraft) => void;
}) {
  const setPoint = (index: number, change: Partial<ProfileDraft['points'][number]>) => {
    onChange({
      ...draft,
      points: draft.points.map((point, i) => (i === index ? { ...point, ...change } : point)),
    });
  };
  return (
    // In the page's Fine-tune curve card, which names it.
    <div className="flex max-w-sm min-w-0 flex-col gap-2 xl:max-w-none">
      <p className="text-body text-ink-muted">
        {formatClock(0)} · {draft.chargeC} {tempSymbol(draft.unit)} (charge temp)
      </p>
      {draft.points.map((point, index) => {
        const timeError = errors[`points.${String(index)}.time`];
        const tempError = errors[`points.${String(index)}.c`];
        const target = locked.has(index);
        return (
          <div key={String(index)} className="flex items-start gap-2">
            <NumberField
              label={`Point ${String(index + 1)} time`}
              hideLabel
              className="flex-1"
              value={point.time}
              readOnly={readOnly || target}
              invalid={Boolean(timeError)}
              hint={timeError}
              onChange={(time) => {
                setPoint(index, { time });
              }}
            />
            <NumberField
              label={`Point ${String(index + 1)} temperature`}
              hideLabel
              className="flex-1"
              unit={tempSymbol(draft.unit)}
              value={point.c}
              readOnly={readOnly || target}
              invalid={Boolean(tempError)}
              hint={tempError ?? (target ? 'Set in Targets' : undefined)}
              onChange={(c) => {
                setPoint(index, { c });
              }}
            />
            {readOnly ? null : (
              // Every row keeps the remove button's width, so the columns line up.
              <div className="flex w-12 shrink-0 justify-center">
                {target ? null : (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove point ${String(index + 1)}`}
                    icon={<X aria-hidden="true" />}
                    onClick={() => {
                      onChange(removePoint(draft, index));
                    }}
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
      {readOnly ? null : (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          icon={<Plus aria-hidden="true" />}
          onClick={() => {
            onChange(addPoint(draft));
          }}
        >
          Add point
        </Button>
      )}
    </div>
  );
}
