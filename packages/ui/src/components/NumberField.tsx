import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '../lib/utils';
import { ReadValue } from './ReadValue';

export interface NumberFieldProps extends Omit<
  ComponentProps<'input'>,
  'value' | 'onChange' | 'type' | 'id'
> {
  /** Always read by screen readers; shown above the field unless `hideLabel` (in a table). */
  label: string;
  /** The text as typed, so a half-typed value stays until it is checked. */
  value: string;
  onChange: (value: string) => void;
  /** Shown inside the field, on the right. */
  unit?: string;
  hideLabel?: boolean;
  invalid?: boolean;
  /** One line under the field; in the critical colour when invalid. */
  hint?: string | undefined;
  /**
   * Read mode (docs/spec/ui.md, Read and edit): the value as text with its unit, no box, where the
   * field would be; "–" when empty.
   */
  readOnly?: boolean;
  /** Beside the label, an InfoButton saying more about the value (a bean's roast notes). */
  info?: ReactNode;
}

/** A short numeric or m:ss input, for tables and rows of values (design system: NumberField). */
export function NumberField({
  label,
  value,
  onChange,
  unit,
  hideLabel = false,
  invalid = false,
  hint,
  readOnly = false,
  className,
  info,
  ...props
}: NumberFieldProps) {
  const id = useId();
  const hintId = useId();
  if (readOnly) {
    return (
      <ReadValue
        label={label}
        value={value.trim() === '' || !unit ? value : `${value} ${unit}`}
        hideLabel={hideLabel}
        numeric
        hint={invalid ? undefined : hint}
        info={info}
        className={className}
      />
    );
  }
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {/* A hidden label takes no room: no row of its own, so no gap over the field. */}
      <span className={cn('flex min-w-0 items-center gap-1', hideLabel && 'contents')}>
        <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-label text-ink-muted'}>
          {label}
        </label>
        {info && !hideLabel ? <span className="-my-1 flex shrink-0">{info}</span> : null}
      </span>
      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={value}
          aria-invalid={invalid || undefined}
          aria-describedby={hint ? hintId : undefined}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          className={cn(
            'h-control-sm w-full rounded-md border bg-surface px-2.5 text-body text-ink tabular-nums hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50',
            invalid ? 'border-critical-text' : 'border-border',
            unit && 'pr-9',
          )}
          {...props}
        />
        {unit ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 text-label text-ink-muted"
          >
            {unit}
          </span>
        ) : null}
      </div>
      {hint ? (
        <p
          id={hintId}
          className={cn('text-label', invalid ? 'text-critical-text' : 'text-ink-muted')}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
