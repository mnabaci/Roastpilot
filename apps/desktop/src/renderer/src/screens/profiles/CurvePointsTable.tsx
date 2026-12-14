import { tempSymbol } from '@roastpilot/shared';
import { Button, formatClock, NumberField } from '@roastpilot/ui';
import { Plus, X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { addPoint, removePoint } from './draft-edits';
import type { DraftErrors, ProfileDraft } from './profile-draft';

/**
 * A value the table shows but doesn't take: a field's height and padding on a quiet fill, so it
 * lines up with the fields around it, its unit at the right as theirs.
 */
function Fixed({ label, value, unit }: { label: string; value: string; unit?: string }) {
  const id = useId();
  return (
    <div className="min-w-0 flex-1">
      <span id={id} className="sr-only">
        {label}
      </span>
      <p
        aria-labelledby={id}
        // A field keeps 6 px over its box for its hidden label; so does this, so every row lines up.
        className="mt-1.5 flex h-control-sm items-center justify-between rounded-md bg-surface-hover px-3.5 text-body text-ink tabular-nums"
      >
        <span>{value}</span>
        {unit ? <span className="text-label text-ink-muted">{unit}</span> : null}
      </p>
    </div>
  );
}

/** Which target a locked point is, in order: dry end and first crack, then drop, the last. */
function targetNames(locked: ReadonlySet<number>): ReadonlyMap<number, string> {
  const indexes = [...locked].sort((a, b) => a - b);
  const last = indexes.pop();
  const names = new Map(indexes.map((index, i) => [index, i === 0 ? 'Dry end' : 'First crack']));
  if (last !== undefined) names.set(last, 'Drop');
  return names;
}

/**
 * The points a curve profile follows, in the Fine-tune curve card, under a Time and Temp heading:
 * charge at 0:00 first. Points the targets set (`locked`) show their values on a quiet fill and
 * their target's name where a point's remove button is ("Set in Targets" on hover), so each value
 * has one place to change it. Every row is a field's height, so the columns line up.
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
  const unit = tempSymbol(draft.unit);
  const names = targetNames(locked);
  const setPoint = (index: number, change: Partial<ProfileDraft['points'][number]>) => {
    onChange({
      ...draft,
      points: draft.points.map((point, i) => (i === index ? { ...point, ...change } : point)),
    });
  };
  /** The last column: a point's remove button, or the target that sets it. */
  const end = (content: ReactNode) => (
    <div className="mt-1.5 flex h-control-sm w-24 shrink-0 items-center">{content}</div>
  );
  const targetTag = (name: string) =>
    end(
      <span title="Set in Targets" className="truncate text-label text-ink-muted">
        {name}
        <span className="sr-only"> · set in Targets</span>
      </span>,
    );
  return (
    // In the page's Fine-tune curve card, which names it.
    <div className="flex max-w-md min-w-0 flex-col gap-2 xl:max-w-none">
      <div aria-hidden="true" className="flex gap-2 text-label text-ink-muted">
        <span className="flex-1">Time</span>
        <span className="flex-1">Temp</span>
        <span className="w-24 shrink-0" />
      </div>
      <div className="flex items-start gap-2">
        <Fixed label="Charge time" value={formatClock(0)} />
        <Fixed label="Charge temp" value={draft.chargeC} unit={unit} />
        {targetTag('Charge')}
      </div>
      {draft.points.map((point, index) => {
        const timeError = errors[`points.${String(index)}.time`];
        const tempError = errors[`points.${String(index)}.c`];
        const name = names.get(index);
        if (name !== undefined || readOnly) {
          return (
            <div key={String(index)} className="flex items-start gap-2">
              <Fixed label={`Point ${String(index + 1)} time`} value={point.time} />
              <Fixed label={`Point ${String(index + 1)} temperature`} value={point.c} unit={unit} />
              {name === undefined ? end(null) : targetTag(name)}
            </div>
          );
        }
        return (
          <div key={String(index)} className="flex items-start gap-2">
            <NumberField
              label={`Point ${String(index + 1)} time`}
              hideLabel
              className="flex-1"
              value={point.time}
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
              unit={unit}
              value={point.c}
              invalid={Boolean(tempError)}
              hint={tempError}
              onChange={(c) => {
                setPoint(index, { c });
              }}
            />
            {end(
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Remove point ${String(index + 1)}`}
                icon={<X aria-hidden="true" />}
                onClick={() => {
                  onChange(removePoint(draft, index));
                }}
              />,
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
