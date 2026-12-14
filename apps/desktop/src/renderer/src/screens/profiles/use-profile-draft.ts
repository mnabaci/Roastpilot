import { maxDropC } from '@roastpilot/core';
import type { AutoProfile, ProfileEntry } from '@roastpilot/shared';
import { useMemo } from 'react';
import { useDeps } from '../../app/app-context';
import { useTemperatureUnit } from '../../features/use-temperature-unit';
import { activeRoaster } from '../../stores/roasters-store';
import { useAuto, useRoasters } from '../../stores/use-stores';
import { draftInUnit } from './draft-units';
import {
  fromDraft,
  toDraft,
  type DraftErrors,
  type DropLimit,
  type ProfileDraft,
} from './profile-draft';

export interface ProfileDraftState {
  draft: ProfileDraft;
  /** Differs from what is saved. */
  edited: boolean;
  errors: DraftErrors;
  /** The profile the draft makes; undefined while it has problems. */
  valid: AutoProfile | undefined;
  /** The hottest drop the active roaster allows, for the Drop cell and the targets' checks. */
  limit: DropLimit;
  change: (next: ProfileDraft) => void;
  discard: () => void;
}

/**
 * Two drafts that say the same; which exact °C values each can read back, and the rise Drop keeps
 * while Development is typed, don't count.
 */
const sameDraft = (a: ProfileDraft, b: ProfileDraft) =>
  JSON.stringify({ ...a, exact: null, keptRise: null }) ===
  JSON.stringify({ ...b, exact: null, keptRise: null });

/** A profile's draft, kept in the store so it survives moving between screens and profiles. */
export function useProfileDraft({ profile }: ProfileEntry): ProfileDraftState {
  const { stores } = useDeps();
  const unit = useTemperatureUnit();
  const keptAsTyped = useAuto((s) => s.drafts[profile.id]);
  // A draft kept from before the unit changed reads in the unit now shown.
  const kept = useMemo(
    () => (keptAsTyped ? draftInUnit(keptAsTyped, unit) : undefined),
    [keptAsTyped, unit],
  );
  const saved = useMemo(() => toDraft(profile, unit), [profile, unit]);
  const draft = kept ?? saved;
  const roaster = activeRoaster(useRoasters((s) => s.roasters));
  const maxTempC = roaster?.maxTempC;
  const roasterName = roaster?.name;
  const limit = useMemo(
    () => ({ maxDropC: maxDropC(maxTempC), roasterName }),
    [maxTempC, roasterName],
  );
  const checked = useMemo(() => fromDraft(draft, profile, limit), [draft, profile, limit]);
  const forget = () => {
    stores.auto.setState((s) => {
      const entries = Object.entries(s.drafts).filter(([id]) => id !== profile.id);
      return { drafts: Object.fromEntries(entries) };
    });
  };
  return {
    draft,
    edited: !sameDraft(draft, saved),
    errors: checked.ok ? {} : checked.error,
    valid: checked.ok ? checked.value : undefined,
    limit,
    change: (next) => {
      // An edit undone by hand is no edit: the list's Edited badge reads the kept drafts.
      if (sameDraft(next, saved)) {
        forget();
        return;
      }
      stores.auto.setState((s) => ({ drafts: { ...s.drafts, [profile.id]: next } }));
    },
    discard: forget,
  };
}
