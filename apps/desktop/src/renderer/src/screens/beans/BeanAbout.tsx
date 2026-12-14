import { beanHints } from '@roastpilot/core';
import type { Bean } from '@roastpilot/shared';
import { CollapsibleCard } from '@roastpilot/ui';
import { HintList } from '../../features/HintList';
import { aboutSummary } from './bean-detail';
import { BeanFields } from './BeanFields';
import type { BeanDraftState } from './use-bean-draft';

/**
 * A bean's record as one folding card (docs/spec/ui.md, Beans screen): its values in a grid,
 * fields in Edit, and its hints at the foot while reading.
 */
export function BeanAbout({
  bean,
  state,
  editing,
  open,
  onOpenChange,
}: {
  bean: Bean | undefined;
  state: BeanDraftState;
  editing: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const hints = bean && !editing ? beanHints(bean) : [];
  return (
    <CollapsibleCard
      title="About this bean"
      summary={aboutSummary(state.draft)}
      open={open}
      onOpenChange={onOpenChange}
    >
      <BeanFields bean={bean} state={state} readOnly={!editing} />
      <HintList hints={hints.map((text) => ({ text }))} className="pt-4" />
    </CollapsibleCard>
  );
}
