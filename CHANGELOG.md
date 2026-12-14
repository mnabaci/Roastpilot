# Changelog

All notable changes to Roastpilot are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Version numbers say how much changed for
a roast: minor for a new roasting capability, patch for everything else
([how versions are picked](docs/spec/install-and-update.md#version-numbers)).

## [Unreleased]

## [0.4.2] - 2026-12-14

### Changed

- **A clearer profile suggestion on the Roast screen:** it no longer offers the default profile as
  a suggestion; a bean with no starred roast says how to get one, and the bean's hints are a short
  list as on the bean page.
- **Plan and ghost side by side:** the temperature card compares with both the plan and a ghost you
  picked, each marked like its line on the chart, instead of switching from one to the other.
- **A calmer chart with a ghost:** the ghost's temperature and RoR follow today's in the legend
  ("Temperature 172.2 °C · ghost 172.0 °C") instead of entries of their own, and its dry end, first
  crack and drop are small ticks at the top of the chart, named when you point at them, so they no
  longer crowd the roast's own labels.

### Fixed

- **A clearer Auto line when RoR runs low:** it says 'adding heat' only while Auto is adding it, and
  'watching it' while RoR is still at or above its aim.
- **Auto keeps the pace into first crack:** on a curve profile Auto aimed for the slower development
  pace up to 45 s before first crack; it now keeps the pre-crack pace until you tap First crack.
- **No pause mid-roast for the Keychain:** after an update macOS could ask for Keychain access in
  the middle of a roast, which paused the app long enough to trip the lost-connection safety stop.
  Roastpilot now asks when it opens, and AI helpers wait until the roast ends.
- **Shorter development no longer steepens the end:** changing Development now moves Drop with it
  so the roast's rise after first crack stays the same, and the Targets card warns when a plan would
  raise RoR after first crack.
- **The heater shows at 100 % again:** under the roast curve, the drum's grey line at 100 % hid the
  heater's when both were full; the drum is now drawn behind.
- **The filter fan keeps running while the drum cools:** it used to stop when bean cooling ended,
  though the hot drum still smokes; it now stops when drum cooling does.

## [0.4.1] - 2026-12-14

### Changed

- **Profile targets lead the curve:** a profile's Targets card reads as the roast runs (charge,
  dry end, first crack, development, drop), each milestone's time with its temperature under it,
  and the curve follows as you type. Change development and drop moves; change first crack and the
  points between it and dry end stretch to keep their place. The BT cap is drop + 3 °C, a dashed
  line named in the preview's legend, and the preview marks charge, the turning point, dry end,
  first crack and drop; a step profile's dashed curve now ends at its drop, not its cap. Dry end is
  one value with the step that ends there. Curve points fold away into Fine-tune curve, where the
  target points are locked and named.

### Fixed

- **Fields in tables line up again:** a profile's steps and other tables had their boxes sitting
  a little lower than the text beside them since 0.4.0.

## [0.4.0] - 2026-11-22

### Added

- **History follows your roaster:** with more than one roaster, History lists the active
  roaster's roasts, as Profiles lists its profiles, and says which under the title. Pick another
  roaster or All roasters there; under All roasters each roast names the roaster it ran on.
  Profiles now says whose profiles they are too.

- **Roast report:** every finished roast now says how it went. Drying, Maillard and development
  as one bar with each phase's length and share; a RoR crash or flick after first crack, or a
  stall before it; missing readings and a short or long development; and for an Auto roast, dry
  end, first crack, development and drop against the plan. It's in History, and on the Roast
  screen as soon as the roast finishes.

- **Taste → next roast:** after you cup a roast, tick how it tasted in History (Sour, Grassy,
  Thin, Flat, Baked, Bitter, Roasty, or Sweet and balanced). Roastpilot suggests one change for
  the next roast, worked out from that roast's own numbers ("Development 1:45 → 2:00 · Sour,
  grassy or thin often means under-developed"), and one click saves it as a new profile for
  that bean. Your roast and its profile never change.

- **AI helpers, if you want them:** off until you turn them on in Settings with your own API key
  (Claude, or Jev for tasting words), billed to you and kept encrypted on your computer. They turn
  your tasting words into taste tags, and a supplier's spec sheet or order page into a bean's
  details. Settings shows who reads what and with which model; roasts, beans and profiles never
  leave your computer, and everything still works by hand without them.

- **Suppliers, kept once:** a bean's supplier is now picked from your suppliers, not typed again;
  type a new name and Add supplier, and Save adds it with the bean. Each supplier keeps its
  website, email, phone and notes: on a bean, its name opens a card with which beans it supplies,
  its website, email and phone (each with Copy) and notes, and Edit supplier. Beans "⋯" › Suppliers lists them with how many beans each has, to change one
  or delete one no bean uses. Your beans' suppliers become supplier records on update, one per
  name (whatever the case, "Çağ Kahve" and "ÇAĞ KAHVE" too); bean files carry the supplier by name, and Fill details picks a supplier you have
  or offers to add a new one with the website and contacts on the sheet.

- **Fill details:** with AI helpers on, a bean in Edit or Add bean fills its empty fields from a
  supplier's spec sheet (pasted, or a PDF) or, with an order link, from the shop's product page:
  origin, process, variety, altitude and the rest, for you to check before Save.

- **Roast notes:** an ⓘ beside a bean's process, species, altitude, screen size, density,
  moisture and decaf says in two or three lines what that value means for roasting and what to
  try. Beans "⋯" › Roasting cheat sheet shows them all on one page, your bean's marked.

### Changed

- **A bean's Low stock badge sits beside its name:** switching between beans no longer moves the
  page down and up; profiles' and roasters' badges do the same.
- **Smaller app:** the installed app is about 35 MB smaller. It no longer ships a second copy of
  the screen libraries that are already built into it.

## [0.3.4] - 2026-11-14

### Changed

- **Beans, profiles and roasters share one page:** the name is the title, and you edit it in
  place; actions sit on the right, and Cancel and Save replace them while you edit.
- **Edit in place, nothing lost:** there's no separate editor page any more. Save waits until
  something changes, and an edit you leave unsaved is kept ("Not saved" on the page, "Edited" in
  the list).
- **Every section is a card that folds** to a one-line summary, and Roastpilot remembers which
  ones you keep open.
- **A bean reads at a glance:** compact tiles with only the values it has, the shop's site
  under the supplier, and tasting notes as chips. Editing is one five-column grid.
- **Copy a profile to another roaster from a picker** once you have more than two roasters, so
  the "⋯" menu stays short.

## [0.3.3] - 2026-11-11

### Changed

- **Beans track green stock only:** the bean page shows what's left in the green bag; roasted
  stock is no longer shown.
- **Take out and Recount take a day,** as Add does, so a change you forgot to log lands on the
  right day.
- **Every Adjust stock tab ends with the same "Then" line** showing the green stock after the
  change; Recount also shows how much it changes.
- **Stock history adds up exactly:** a roast you delete stays in the history as "Roasted ·
  roast deleted", so the green it used is still counted.

## [0.3.2] - 2026-11-09

### Added

- **Stock history on every bean:** how often and how much you bought and roasted, your weekly
  pace and how long the green lasts, a chart of the green stock over time, and every purchase,
  roast and adjustment.
- **Take out stock** for beans that leave the bag without a roast (given away, spilled, a
  sample), with a note on why.
- **Species** on a bean (Arabica, Robusta and more).
- **Select mode on Beans and Roasters**, as on History and Profiles: tick several to export,
  archive or delete them at once.

### Changed

- **Batch plans follow your green stock:** a bean's batches are worked out from what's left, in
  equal batches around its profile's batch, and update after every roast or new bag. Add stock
  only asks for the weight and the date.
- **One Adjust stock dialog** on a bean for Add, Take out and Recount.
- **The Batch calculator opens as a dialog**, with common order sizes and a clearer plan.
- **Beans, Profiles and Roasters open to read:** Edit turns a record into fields, with Cancel
  and Save at the top.
- **Roasters:** the connection fits in one compact card; Use this roaster, Connect and Edit sit
  at the top, and a button that has to wait says why.
- **Ratings are stars everywhere; favourites are a heart.**
- **Folding cards animate** open and closed, and the Roast setup card takes two lines.
- **Archived beans say so** in the list.
- **Buttons are one size** across forms, Settings and page headers.

### Fixed

- **Return to stock at Clear** now puts the batch back on top of the green stock, instead of
  setting the stock to the batch's weight.
- **Clear on the Roast screen** is no longer cut off.
- **Rate of rise** shows a dash until charge, as the chart does.

## [0.3.1] - 2026-11-09

### Added

- **Compare as a table:** total time, turning point, dry end, first crack, development, drop,
  weight loss and rating for this roast, the compared one and the difference.
- **The compared roast's heater, fan and drum** show dashed in the strip under the chart.

### Changed

- **Move a step by dragging it:** the row follows the cursor, the others slide out of the way and
  a faint row shows where it lands. Escape puts it back; Space picks it up from the keyboard.
- **Roast details fold into one line** (bean, weights, loss, rating, the start of the notes), and
  stay open or folded as you left them.
- **History rows show the whole line on hover:** the bean name shortens first, so the profile
  stays readable.
- **One tooltip style** across the app.

### Fixed

- **The History header no longer wraps** onto two lines in a small window.

## [0.3.0] - 2026-11-09

### Added

- **Auto or Manual on every roast:** History says how each roast ran, with the profile's name for
  Auto, in the list and as a badge on the open roast.
- **Order link on a bean:** paste where you bought it, then Order again opens it in your browser.
- **A roast table on the bean page:** each roast's time, first crack, drop, green → roasted weight,
  loss and rating, and how it ran. Click a row to open that roast in History.

### Changed

- **A bean's details are a card of tiles**, with its hints underneath, using the width of the
  window.

### Fixed

- **Auto's stall guard no longer trips at the start of Maillard**, when RoR falls fast after the
  heater steps down but levels out well above a stall. It still trips on a roast that's really
  stalling.

## [0.2.0] - 2026-11-08

### Added

- **°F:** Settings › Appearance › Temperature shows and takes every temperature in °F; RoR and
  offsets scale by 1.8 (10 °C/min reads 18 °F/min). Roastpilot files stay in °C.
- **Export and import beans, profiles and roasters** as Roastpilot files, from each screen's "⋯",
  like roasts. Nothing of yours is overwritten: a clash comes in as "(imported)".
- **Select several profiles** to export or delete in one go.
- **Move a step** in the profile editor by its handle, or with Alt+↑ / Alt+↓.
- **Mark as calibrated** on your own profiles.
- **Preheat hold by batch:** a shorter hold when a roast ended in the last 20 minutes, shown before
  Start and changeable for that roast.
- **A note when the batch is more than 10 % off** what the profile is tuned for.

### Changed

- **The built-in Skywalker Light profiles and Auto's default gains are retuned** from real Auto
  roasts (356 g batch, new heat estimates, last step "To first crack"). Your own profiles and an
  existing roaster's gains keep their values.
- **The profile editor** shows the preview under the top values, with steps and curve points side
  by side.
- **During a roast** the chart legends show the latest values, the top bar names the roaster, and
  "Stay with the roaster" shows above Preheat.
- **"End roast" is "Stop preheat" or "Stop roast"**, and History marks a stopped roast.
- **Start is offered from the preheat hold on**, not while the drum is still cooling or climbing.
- **The setup card** labels the suggested profile and says why; bean hints name their cause.
- **A copy to another roaster** is named after where it came from, and only one is made.
- **An unplugged roaster's banner** offers Disconnect instead of an Acknowledge that can't work.

### Fixed

- A profile edit undone by hand no longer shows Edited with no Save.
- Previewing an "Until done" sound plays it once.
- The finished roast card's Done is remembered across tabs; Clear says the roast stays in History.
- Profiles saved with a 1970 date now get the real one.
- Switching °F back to °C no longer shifts profile values you didn't touch.
- The now line breaks under a marker label instead of running through it.
- Importing a file that's empty, too big or from a newer version says so clearly.

## [0.1.2] - 2026-11-08

### Added

- **Roast chart aids:** while roasting, a faint projection of where the temperature is heading at
  this RoR, a now line, a temperature axis fitted to the roast, and drying, Maillard and
  development bands behind the curve; each is a switch in Settings › Chart.
- **Coach in manual roasts:** a card above the sliders suggests what Auto would set now, and why,
  with Apply; and a heads-up before first crack and before drop.
- **macOS updates install by themselves**, as on Windows: downloaded in the background, checked,
  and installed when you quit or press Restart to update, once Roastpilot is in Applications.

### Changed

- **The roast chart focuses on the roast:** from Start it shows 0:30 before charge to a minute past
  the expected drop, growing smoothly if the roast runs long; the preheat is still saved.
- **History opens each roast's chart on the roast**, with Show preheat to see everything recorded.
- **Each profile sets its own soak**, or none; the Soak time setting moved into profiles.
- **A calmer, more consistent look on every screen:** matching sizes and spacing, buttons for a
  choice at the right with the quiet one first, and clearer Dismiss and Done buttons.

### Fixed

- The Simulator no longer jumps to the hot drum's temperature at Drop, which tripped Too hot.
- The Drop label no longer sits on the chart's current point.
- A fresh install no longer logs a warning about the roaster's connection.

## [0.1.1] - 2026-11-07

### Changed

- **Resume auto** in a curve phase picks up from the heater as you left it and moves 5% per 10 s
  to the phase's own value, instead of jumping to it.
- **Settings › Sounds:** a compact Volume slider that lines up with Voice and Repeat.
- **Edit menu:** only Undo, Redo, Cut, Copy, Paste and Select All; macOS's Dictation, Emoji and
  AutoFill items are switched off.

### Fixed

- **macOS:** the app opens again: 0.1.0 wasn't signed at all, so macOS called it damaged. 0.1.1 is
  ad-hoc signed; macOS asks once, then Privacy & Security → Open Anyway.
- **Security:** build tools updated for three security alerts (esbuild, glob, minimatch). Nothing
  changes in the app.

## [0.1.0] - 2026-11-07

The first release.

### Added

- **Roasters:** connect a modded Skywalker over USB serial (SkyCommand sketch, protocol version 1)
  or the built-in Simulator. Roaster records with batch sizes, safety limits, temperature offset,
  preheat hold, PID tuning and drum speed. The app remembers the roaster and lists likely ports.
- **Safety:** max temperature, lost connection, max roast time and stalled-temperature rules on
  every reading and every second; Emergency stop; heater lock until you acknowledge; safe stop on
  quit, sleep and crash; the computer kept awake while a roaster is connected.
- **Manual roasting:** Preheat, Start, First crack, Drop and Cool, with heater, fan, drum and
  filter controls; charge point and turning point found on their own; bean cooling and drum
  cooling side by side after Drop; End roast.
- **Auto:** step profiles (end temperature, duration and RoR range per step, planned fan) and curve
  profiles that follow the curve's rate of rise. Between-batch preheat, dry end by temperature,
  development time after first crack, auto drop and cooling. Hand any output back to manual and
  Resume auto. Shows how far the roast is from its plan and what RoR the step aims for.
- **Profiles screen:** built-in Light profile for the Skywalker; duplicate, edit steps and curve
  points with a preview; build a curve from milestones.
- **Live chart:** temperature and RoR with smoothing, the profile's curve, markers and an
  outputs strip for heater, fan and drum. Hover to read values.
- **History:** every roast saved to a local SQLite database; compare roasts, star favourites, make
  a step or curve profile from a roast, delete. Export as Roastpilot files or CSV; import
  Roastpilot files and Artisan `.alog` roasts.
- **Beans:** bean library, green stock that goes down with each roast, weight loss, and a batch
  calculator.
- **Ghost roasts:** a past roast drawn behind the live curve, picked for you, changeable.
- **Sounds:** cues for charge soon, beans in, listen for first crack, dump beans and Auto stopped,
  each with its own voice, volume and repeat.
- **Logs screen:** the app's log, live, and Open log folder in the app menu.
- **Install and update:** installers on GitHub Releases. Windows updates in the background and
  installs on quit or Restart to update, never mid-roast; macOS says when a new version is out.
  Settings › About shows the version and updates. The database is backed up before migrations.
- **Safety notice** on first launch: Roastpilot switches a heater, so stay with the roaster.
  Help → Safety notice shows it again.
- **Theme:** Dark, Light or Match system, in Settings › Appearance.
- **Toasts** for actions that fail or are refused, and for import and export results.
