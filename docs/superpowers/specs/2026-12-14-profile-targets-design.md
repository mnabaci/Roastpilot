# Profile targets lead the curve

Date: 2026-12-14 · Status: design, awaiting review

## Problem

A profile's Targets (charge, dry end, development, BT cap, batch), its Steps and its Curve points are
separate numbers that nothing links. Setting Development to 0:45 changes when Auto drops but not the
curve the preview draws. Dry end 150 °C lives in three places: the Dry end target, the Heat on step's
"Ends °C" and the curve point at 5:05. The preview shows only Dry end and Drop; charge, first crack,
the development stretch and the cap aren't drawn. Step profiles have the same split.

Goal: as simple and as friendly as possible. You set a few targets, and the curve, the steps and the
chart follow. Nothing to keep in sync by hand.

## Decisions

- **Targets lead.** You edit a handful of targets; the curve is reshaped from them, live in the preview.
- **Six values, not twelve.** Charge, Dry end (time + temp), First crack (time + temp), Development,
  Drop temp, and Total (shown, not edited: first crack + development).
- **Turning point is not a target.** It is a result of charge temperature and batch, so it is only drawn
  on the chart (the curve's lowest point).
- **The BT cap is automatic:** drop temp + 3 °C, as the milestone builder already sets it. It is drawn
  on the chart, never entered.
- **Hand-set points stretch with the targets.** A curve point between two targets keeps its share of
  the way between them, in time and in temperature, so your tuning survives.
- **Curve points are folded away** as a closed "Fine-tune curve" card. Dragging points on the preview
  stays.
- **Dry end links to its step on both kinds.** Dry end is the step that ends at dry end, on step and
  curve profiles; development and drop set the planned drop. The steps table keeps heat, fan, RoR and
  backups.
- **Built in the editor only (option B).** Profiles keep storing curve points, `devTimeS`, `capC` and
  `dryEndC`. Auto, saved roasts' profile copies and profile files don't change, and nothing is
  migrated.

## The Targets card (curve profile)

| Target      | Edits         | Example (Light · Curve) | Moves                                           |
| ----------- | ------------- | ----------------------- | ----------------------------------------------- |
| Charge      | temp          | 180 °C                  | `chargeC` and the first point                   |
| Dry end     | time and temp | 5:05 · 150 °C           | `dryEndC` and the dry-end point                 |
| First crack | time and temp | 9:18 · 190 °C           | the first-crack point                           |
| Development | time          | 1:45                    | `devTimeS`, and the drop point's time           |
| Drop        | temp          | 197 °C                  | the last point's temp, and `capC` (drop + 3 °C) |
| Total       | shown only    | 11:03                   | first crack + development                       |

The card reads as the roast runs, one column per milestone: Charge, Dry end, First crack (curve
profiles only), Development, Drop, then Tuned for (the batch). Read, each column shows the
milestone's time large (`text-heading`) and its temperature under it, quieter: Charge "180 °C" and
"Start"; Development "1:45" and "16 % of the roast"; Drop the Total "11:03" and "197 °C". In Edit the
same columns hold the fields, times on the top row and temperatures below; times the card doesn't take
(charge at 0:00, the Total) show as text at a field's height so the rows line up. Total is not a
separate cell: it is Drop's time.

Folded, the card reads "180 °C charge · dry end 5:05 at 150 °C · first crack 9:18 at 190 °C · 1:45
development · drop at 197 °C · 11:03".

**Reading the targets from a saved profile** (no new fields):

- Charge: `chargeC`, the first point.
- Drop: the last point (time and temp). Total is its time.
- First crack: the curve at drop time − `devTimeS`.
- Dry end: the curve where it first reaches `dryEndC` after the turning point.

Light · Curve has real points at both (5:05 150 °C and 9:18 190 °C). Where a profile has no point
exactly at dry end or first crack, the editor inserts one, read off the curve, when you first edit a
target; the curve's shape doesn't change.

## What an edit does

The targets split the curve into stretches: charge → dry end → first crack → drop (the turning point
is just a point in the first stretch). Changing a target moves its point, and every point between it
and its neighbouring targets is stretched to keep its share of the way, in time and in temperature.

- **Development 1:45 → 0:45:** drop moves from 11:03 to 10:03, and from 197 to 193 °C, so the
  development stretch keeps its average RoR (7 °C over 1:45 is 3 °C over 0:45). The 9:18–10:03
  stretch is redrawn at its shares; Total reads 10:03. Added after a roast at 0:35 with drop left at
  197 °C planned 12 °C/min after first crack and its RoR rose there; the Targets card now also warns
  when a plan's RoR after first crack is above its RoR in the minute before.
- **First crack 9:18 → 8:30:** the dry end → first crack stretch shrinks, so the hand-set 6:19 165 °C
  point moves to about 6:02 at the same share of the rise. Drop moves to 10:15 to keep 1:45 of
  development.
- **Drop 197 → 202 °C:** the last point rises, the points after first crack rise at their shares, and
  the cap becomes 205 °C.
- **Charge 180 → 190 °C:** the first point rises; the charge → dry end stretch keeps its shares, so the
  turning point lifts with it (87 → 94.5 °C, approved).

## Checks

Shown as one line next to the field, as now; Save waits until there are none.

- Dry end before first crack, both after the turning point; temperatures rise from dry end to first
  crack to drop.
- Development 0:30–10:00, Total at most 18:00, charge 100–230 °C (the profile's existing limits).
- The cap (drop + 3 °C) stays under the roaster's limit; otherwise the Drop field says so: "Drop must be
  below 225 °C on Skywalker".

## The preview chart

Draws every target, each named once like the Roast screen's markers:

- the five markers Charge, TP (where the curve is lowest), Dry end, First crack and Drop;
- no phase bands: in a chart this small the markers already show the phases;
- the cap as a thin dashed line layer named "Cap" in the chart legend, its value on hover, never a
  label over the Drop marker. (RoastChart's `level-line` aid, built for this, stays available but the
  preview doesn't use it.)

It redraws as you type, as it does for points today.

## Step profiles

The dashed curve already comes from the steps. Linked instead of duplicated:

- **Dry end** is one value with the step whose Ends °C equals it (Heat on on Light · Steps): change
  either and both change. With no such step, Dry end sets only `dryEndC`, as now. Curve profiles link
  the same way (Heat on on Light · Curve), and there the dry-end point moves with it too.
- **Development** and **Drop** set the planned drop, its time and its temperature (cap = drop + 3 °C);
  the curve's last part follows. The dashed step curve now ends at the drop temperature (cap − 3 °C,
  197 °C on Light · Steps), not at the cap, on the Profiles preview and the Roast screen alike (one
  shared function).
- The Targets card shows Charge, Dry end (a temperature, "150 °C" over "With its step"), Development
  and Drop (its temperature, with the planned Total). Step times stay in the steps table: there they
  are backups, not targets.
- The chart gets the same markers.

## Fine-tune curve

The Curve points table moves into a CollapsibleCard "Fine-tune curve", closed by default (its open
state kept like the other cards). Under a "Time" / "Temp" heading every row is one field's height.
Read, every value is plain text. In Edit, charge (0:00) and the points that are targets (dry end, first
crack, drop) show their values on a quiet `surface-hover` fill with their target's name where a point's remove button goes ("Charge", "Dry end",
"First crack", "Drop"; title and screen-reader text "Set in Targets"), so there's one place to change
each. Hand-set points are fields with a remove button. Dragging a hand-set point on the preview works
as today, within its neighbours; target points move with the Targets card.

## Units

Pure functions in `packages/core` (profiles):

- `profileTargets(profile)`: the six values read from a profile.
- `withTargets(profile, targets)`: the profile with its points moved and stretched, `chargeC`,
  `dryEndC`, `devTimeS` and `capC` set. Never touches phases or fan steps.
- Step profiles: the same two, linking dry end to its step.

The editor's Targets card calls these on each change; the preview reads the edited draft as now.

## Testing

- Core: reading targets from Light · Curve and Light · Steps; each example above; inserting a missing
  dry-end or first-crack point; the checks; a round trip (read, apply unchanged) changes nothing.
- UI: editing Development reshapes the preview and Total; a check message shows and blocks Save; the
  Fine-tune curve card is closed by default and shows target points locked.
- The roast controller's tests stay as they are: nothing it reads changes shape.

## Out of scope

- Changing what Auto does during a roast.
- The milestone builder's create flow, which stays as is (it becomes largely the same card).
- Batch-size scaling of the curve.
