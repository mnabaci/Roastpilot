import { cn } from '@roastpilot/ui';
import { Lightbulb, type LucideIcon } from 'lucide-react';

/** One quiet line with its icon; a bean hint's is the Lightbulb. */
export interface Hint {
  text: string;
  icon?: LucideIcon;
}

/** Quiet lines with an icon each, as on the bean page and the Roast screen's setup. */
export function HintList({ hints, className }: { hints: readonly Hint[]; className?: string }) {
  if (hints.length === 0) return null;
  return (
    <ul className={cn('flex flex-col gap-1.5 border-t border-border', className)}>
      {hints.map(({ text, icon: Icon = Lightbulb }) => (
        <li key={text} className="flex items-start gap-2 text-label text-ink-muted">
          <Icon aria-hidden="true" className="mt-px size-4 shrink-0" />
          {text}
        </li>
      ))}
    </ul>
  );
}
