import { beanHints, suggestProfile } from '@roastpilot/core';
import type { Bean, Roaster, RoastSetup, RoastSummary } from '@roastpilot/shared';
import { Button, NumberField, SelectField } from '@roastpilot/ui';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { HintList } from '../../features/HintList';
import { beanDetail } from '../beans/bean-detail';
import { useAuto, useSettings } from '../../stores/use-stores';
import { useSaveSettings } from '../settings/use-save-settings';
import { batchWarning, setupForBean, stockWarning, tunedForG } from './roast-setup';
import { useActiveProfile } from './use-active-profile';

const NONE = 'none';

/** Bean, batch and the suggested profile for the next roast (docs/spec/ui.md, Before preheat). */
export function SetupForm({
  setup,
  beans,
  roaster,
  roasts,
  onChange,
}: {
  setup: RoastSetup;
  beans: readonly Bean[];
  roaster: Roaster | undefined;
  roasts: readonly RoastSummary[];
  onChange: (setup: RoastSetup) => void;
}) {
  const mode = useSettings((s) => s.settings.roastMode);
  const coach = useSettings((s) => s.settings.coachInManual);
  const profiles = useAuto((s) => s.profiles);
  const active = useActiveProfile();
  const saveSettings = useSaveSettings();
  const [batchText, setBatchText] = useState<string>();
  const bean = beans.find((b) => b.id === setup.beanId);
  const suggestion =
    mode === 'auto'
      ? suggestProfile({
          bean,
          beans,
          roasts,
          available: profiles.map((e) => e.profile.id),
        })
      : undefined;
  const suggested = profiles.find((e) => e.profile.id === suggestion?.profileId);
  const picked = suggested !== undefined && suggested.profile.id === active?.profile.id;
  const batch = batchText ?? (setup.batchG === null ? '' : String(setup.batchG));
  const warning = stockWarning(bean, setup.batchG);
  const tunedFor = tunedForG({ roastMode: mode, coachInManual: coach }, active?.profile);
  const batchNote = bean ? batchWarning(setup.batchG, tunedFor) : undefined;
  return (
    <>
      <SelectField
        label="Bean"
        value={setup.beanId === null ? NONE : String(setup.beanId)}
        options={[
          { value: NONE, label: 'No bean' },
          ...beans
            .filter((b) => !b.archived || b.id === setup.beanId)
            .map((b) => ({ value: String(b.id), label: b.name, detail: beanDetail(b) })),
        ]}
        onChange={(value) => {
          if (!roaster) return;
          const picked = beans.find((b) => String(b.id) === value);
          setBatchText(undefined);
          onChange(
            setupForBean(picked, {
              plan: { roaster, profiles, autoProfileG: active?.profile.batchG },
              roasts,
              profileId: active?.profile.id ?? null,
            }),
          );
        }}
      />
      {bean ? (
        <NumberField
          label="Batch"
          unit="g"
          value={batch}
          onChange={(value) => {
            setBatchText(value);
            const grams = Number(value);
            onChange({ ...setup, batchG: grams > 0 ? grams : null });
          }}
        />
      ) : null}
      {batchNote ? <p className="text-label text-ink-muted">{batchNote}</p> : null}
      {warning ? <p className="text-label text-critical-text">{warning}</p> : null}
      {bean && suggestion && !suggestion.fallback && suggested && !picked ? (
        // What it is, which one, and why; hidden once it is the one picked.
        <section
          aria-label="Suggested profile"
          className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2"
        >
          <p className="text-label text-ink-muted">Suggested</p>
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-body text-ink">{suggested.profile.name}</p>
            <Button
              size="sm"
              className="shrink-0"
              aria-label={`Use ${suggested.profile.name}`}
              onClick={() => {
                saveSettings({ autoProfile: suggested.profile.id });
              }}
            >
              Use
            </Button>
          </div>
          <p className="text-label text-ink-muted">{suggestion.reason}</p>
        </section>
      ) : null}
      {bean ? (
        <HintList
          hints={[
            // Only the default to offer: say how to get a real suggestion instead.
            ...(suggestion?.fallback
              ? [
                  {
                    text: `Star a roast of ${bean.name} you liked, and its profile is suggested here`,
                    icon: Star,
                  },
                ]
              : []),
            ...beanHints(bean).map((text) => ({ text })),
          ]}
          className="pt-3"
        />
      ) : null}
    </>
  );
}
