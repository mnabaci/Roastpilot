import { tempSymbol } from '@roastpilot/shared';
import { TriangleAlert } from 'lucide-react';
import { cn, formatClock, formatNumber, NumberField } from '@roastpilot/ui';
import { useId, type ReactNode } from 'react';
import type { DraftErrors, ProfileDraft } from './profile-draft';

type FieldKey =
  | 'chargeC'
  | 'dryEndTime'
  | 'dryEndC'
  | 'firstCrackTime'
  | 'firstCrackC'
  | 'devTime'
  | 'dropC'
  | 'batchG';

/**
 * One milestone, in the order the roast meets it: its name, then its time large and its
 * temperature under it, quieter, read or as fields. Fields keep their own names for screen readers
 * ("Dry end", "Dry end temp"), shown once above as the milestone's name.
 */
function Milestone({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex min-w-0 flex-col gap-1">
      <span id={id} className="text-label text-ink-muted">
        {title}
      </span>
      {children}
    </div>
  );
}

/** A read value, large (`main`) or quiet under it, labelled for screen readers. */
function Value({ label, text, main }: { label: string; text: string; main?: boolean }) {
  const id = useId();
  return (
    <>
      <span id={id} className="sr-only">
        {label}
      </span>
      <p
        aria-labelledby={id}
        className={cn(
          'truncate tabular-nums',
          main ? 'text-heading text-ink' : 'text-label text-ink-muted',
        )}
      >
        {text}
      </p>
    </>
  );
}

/**
 * In Edit, a time the card doesn't take (charge at 0:00, the Total): a field's height, so the rows
 * of times and temperatures line up across the card.
 */
function FixedTime({ label, text }: { label: string; text: string }) {
  const id = useId();
  return (
    <>
      <span id={id} className="sr-only">
        {label}
      </span>
      <p
        aria-labelledby={id}
        className="flex h-control-sm items-center text-body text-ink tabular-nums"
      >
        {text}
      </p>
    </>
  );
}

/**
 * A profile's targets (docs/spec/ui.md, Profiles screen), as the roast runs: Charge, Dry end, First
 * crack (a curve profile's), Development, Drop, then the batch it was tuned for. A milestone shows
 * its time large and its temperature under it; Drop's time is the Total, first crack +
 * development. In Edit the same columns hold the fields, time above temperature. Under them, a
 * plan that raises RoR after first crack says so; Save still works.
 */
export function TargetFields({
  draft,
  errors,
  steps,
  totalS,
  devS,
  rorRise,
  readOnly,
  onChange,
}: {
  draft: ProfileDraft;
  errors: DraftErrors;
  steps: boolean;
  /** The planned drop, from the last profile that worked. */
  totalS: number | undefined;
  /** Its development, for its share of the roast. */
  devS: number | undefined;
  /** The line saying the plan raises RoR after first crack (development-draft.ts), if it does. */
  rorRise: string | undefined;
  readOnly: boolean;
  onChange: (part: Partial<ProfileDraft>) => void;
}) {
  const temp = tempSymbol(draft.unit);
  const withTemp = (value: string) => (value.trim() === '' ? '–' : `${value} ${temp}`);
  const field = (key: FieldKey, label: string, unit?: string, hint?: string) => (
    <NumberField
      key={key}
      label={label}
      hideLabel
      value={draft[key]}
      invalid={Boolean(errors[key])}
      hint={errors[key] ?? hint}
      {...(unit ? { unit } : {})}
      onChange={(value) => {
        onChange({ [key]: value });
      }}
    />
  );
  const share =
    totalS !== undefined && devS !== undefined && totalS > 0
      ? `${formatNumber((devS / totalS) * 100, 0)} % of the roast`
      : 'After first crack';
  return (
    <div
      className={cn(
        'grid items-start gap-x-4 gap-y-4',
        steps ? 'grid-cols-5' : 'grid-cols-3 xl:grid-cols-6',
      )}
    >
      <Milestone title="Charge">
        {readOnly ? (
          <>
            <Value label="Charge temp" text={withTemp(draft.chargeC)} main />
            <Value label="Charge time" text="Start" />
          </>
        ) : (
          <>
            {steps ? null : <FixedTime label="Charge time" text="0:00" />}
            {field('chargeC', 'Charge temp', temp)}
          </>
        )}
      </Milestone>
      <Milestone title="Dry end">
        {steps ? (
          readOnly ? (
            <>
              <Value label="Dry end temp" text={withTemp(draft.dryEndC)} main />
              <Value label="Dry end step" text="With its step" />
            </>
          ) : (
            field('dryEndC', 'Dry end', temp)
          )
        ) : readOnly ? (
          <>
            <Value label="Dry end time" text={draft.dryEndTime || '–'} main />
            <Value label="Dry end temp" text={withTemp(draft.dryEndC)} />
          </>
        ) : (
          <>
            {field('dryEndTime', 'Dry end')}
            {field('dryEndC', 'Dry end temp', temp)}
          </>
        )}
      </Milestone>
      {steps ? null : (
        <Milestone title="First crack">
          {readOnly ? (
            <>
              <Value label="First crack time" text={draft.firstCrackTime || '–'} main />
              <Value label="First crack temp" text={withTemp(draft.firstCrackC)} />
            </>
          ) : (
            <>
              {field('firstCrackTime', 'First crack')}
              {field('firstCrackC', 'First crack temp', temp)}
            </>
          )}
        </Milestone>
      )}
      <Milestone title="Development">
        {readOnly ? (
          <Value label="Development time" text={draft.devTime || '–'} main />
        ) : (
          field('devTime', 'Development')
        )}
        <Value label="Development share" text={share} />
      </Milestone>
      <Milestone title="Drop">
        {/* Drop's time is the Total: it moves with first crack and development. */}
        {readOnly ? (
          <>
            <Value label="Total" text={totalS === undefined ? '–' : formatClock(totalS)} main />
            <Value label="Drop temp" text={withTemp(draft.dropC)} />
          </>
        ) : (
          <>
            {steps ? null : (
              <FixedTime label="Total" text={totalS === undefined ? '–' : formatClock(totalS)} />
            )}
            {field('dropC', 'Drop', temp)}
            {steps ? (
              <Value
                label="Total"
                text={totalS === undefined ? '–' : `Total ${formatClock(totalS)}`}
              />
            ) : null}
          </>
        )}
      </Milestone>
      <Milestone title="Tuned for">
        {readOnly ? (
          <>
            <Value label="Batch" text={draft.batchG ? `${draft.batchG} g` : '–'} main />
            <Value label="Batch size" text="Batch size" />
          </>
        ) : (
          field('batchG', 'Tuned for', 'g', 'Batch size')
        )}
      </Milestone>
      {rorRise === undefined ? null : (
        <p className="col-span-full flex items-center gap-1.5 text-label text-heat tabular-nums">
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
          {rorRise}
        </p>
      )}
    </div>
  );
}
