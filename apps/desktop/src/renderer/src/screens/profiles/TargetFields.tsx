import { tempSymbol } from '@roastpilot/shared';
import { formatClock, NumberField, ReadValue } from '@roastpilot/ui';
import type { DraftErrors, ProfileDraft } from './profile-draft';

type TargetKey =
  | 'chargeC'
  | 'dryEndTime'
  | 'dryEndC'
  | 'firstCrackTime'
  | 'firstCrackC'
  | 'devTime'
  | 'dropC'
  | 'batchG';

interface TargetCell {
  key: TargetKey;
  label: string;
  /** `temp`: the draft's temperature unit. */
  unit?: 'temp' | 'g';
  /** One line under the field while it has no error. */
  hint?: string;
}

const CHARGE: TargetCell = { key: 'chargeC', label: 'Charge temp', unit: 'temp' };
const DEVELOPMENT: TargetCell = { key: 'devTime', label: 'Development' };
// The BT cap is drop + 3 °C: drawn on the preview, never typed.
const DROP: TargetCell = { key: 'dropC', label: 'Drop', unit: 'temp' };
// The batch it was tuned for: a different batch on the Roast screen runs off its plan.
const BATCH: TargetCell = { key: 'batchG', label: 'Tuned for', unit: 'g', hint: 'Batch size' };

/** A curve profile's: each moves its point on the curve, and the points between follow. */
const CURVE_CELLS: readonly TargetCell[] = [
  CHARGE,
  { key: 'dryEndTime', label: 'Dry end' },
  { key: 'dryEndC', label: 'Dry end temp', unit: 'temp' },
  { key: 'firstCrackTime', label: 'First crack' },
  { key: 'firstCrackC', label: 'First crack temp', unit: 'temp' },
  DEVELOPMENT,
  DROP,
];

/** A step profile's: its steps keep their own times, and dry end is one value with its step. */
const STEP_CELLS: readonly TargetCell[] = [
  CHARGE,
  { key: 'dryEndC', label: 'Dry end', unit: 'temp' },
  DEVELOPMENT,
  DROP,
];

/**
 * A profile's targets (docs/spec/ui.md, Profiles screen): charge, dry end, first crack (a curve
 * profile's), development and drop to type; Total, when it drops, shown; then the batch it was
 * tuned for.
 */
export function TargetFields({
  draft,
  errors,
  steps,
  totalS,
  readOnly,
  onChange,
}: {
  draft: ProfileDraft;
  errors: DraftErrors;
  steps: boolean;
  /** The planned drop, from the last profile that worked. */
  totalS: number | undefined;
  readOnly: boolean;
  onChange: (part: Partial<ProfileDraft>) => void;
}) {
  const field = ({ key, label, unit, hint }: TargetCell) => (
    <NumberField
      key={key}
      label={label}
      value={draft[key]}
      readOnly={readOnly}
      invalid={Boolean(errors[key])}
      hint={errors[key] ?? hint}
      {...(unit ? { unit: unit === 'temp' ? tempSymbol(draft.unit) : unit } : {})}
      onChange={(value) => {
        onChange({ [key]: value });
      }}
    />
  );
  return (
    <div className="grid grid-cols-4 items-start gap-3 xl:grid-cols-5">
      {(steps ? STEP_CELLS : CURVE_CELLS).map((cell) => field(cell))}
      <ReadValue label="Total" value={totalS === undefined ? '' : formatClock(totalS)} numeric />
      {field(BATCH)}
    </div>
  );
}
