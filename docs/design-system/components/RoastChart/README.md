# RoastChart

The live roast chart: temperature against the target curve, rate of rise on a right axis, and the ghost roast behind; heater and fan in a strip underneath.

## Layers (back to front)

1. Phase bands (an aid, below): behind the grid.
2. Grid: `chart-grid`, 1px, translucent so it shows the same on every band.
3. Level line (an aid, below): a temperature to stay under, when a screen asks for one.
4. Ghost temperature and RoR: `ghost`, 2px.
5. Target curve: `target`, 2px dashed 6 6.
6. RoR: `air`, 2px, right axis 0–30 °C/min.
7. ET (environment temperature), on a roaster with an ET probe: `env`, 2px, on the temperature axis, behind the live temperature; no dot.
8. Live temperature: `heat`, 3.5px, round joins; current point as a 6px dot.
9. Event markers (First crack, Drop): 1.5px dashed vertical in `ink`, labelled at the top. A label that would sit on the current-point dot (Drop, at the hottest point) moves down a row, so both stay readable. Another roast's moments (`tone: 'ghost'`: the ghost's dry end, FC and drop) are not lines: a short solid tick, 3px wide and 12px tall, hanging from the plot's top edge in the axis text's colour (`ink-muted`: the `ghost` grey is too faint to find at a glance), with no label, so they never crowd the roast's own labels or sit on its lines. The hover readout names one when the pointer is within 8px of it (`Ghost FC · 9:24`, `label` in `ink-muted` after the hover time), and the chart's text alternative lists them (`Ghost dry end 5:02, Ghost FC 9:24`). Not drawn in the outputs strip.
10. Projection and now line (aids, below), then the current-point dot on top.

## Aids (during a roast)

Drawn faint, so they never compete with the curves; none has a legend entry or a hover value. Each is a switch in Settings › Chart.

- **Phase bands:** full-width fills in `band-low`, `band-mid` and `band-high` for drying, Maillard and development, stronger as the beans darken; a faint step apart in both themes, under the grid. Each band's name sits inside its own band, `label` style in `ink-muted` on a `surface` chip (so it keeps 4.5:1 and the grid never cuts it): vertically centred in the band's visible part, else at its top, else its bottom; just right of the Charge line (8px in) when it is in view, else at the plot's right edge, else just right of another marker's line. It never covers a curve, the projection, the now line, a marker's line or label, or another band's name: a band with no free spot, or too thin, has none.
- **Projection:** a straight 2px line in the colour of the line it continues (`heat` for temperature), dashed 4 4 with round caps, at 55 % opacity: dotted-looking, so it never reads as the target's 6 6 dashes.
- **Time span:** a stretch of time picked out by History's Roast report (the finding you point at): `ink` at 8 % opacity, full height, behind the grid and lines in the chart and the outputs strip, edged by 1px `ink` lines at 40 %; a moment is the line alone.
- **Level line:** a temperature to stay under, such as a BT cap, available to any screen (none uses it today: the Profiles preview draws its cap as a thin dashed line layer named "Cap" in the legend): 1px `ink-muted` at 55 % opacity, dashed 4 4, across the plot, behind the projection's place in the stack; its name and value in the unit shown ("Cap 200 °C") in `label` style, `ink-muted` at full strength, right-aligned 8px in from the plot's right edge and 4px above the line. The temperature axis grows to fit it.
- **Now line:** 1px solid `ink-muted` at 55 % opacity through the chart and the outputs strip, broken 2px clear of any marker label it would cross; the hover line is the dashed one.
- **Time window and temperature floor:** the chart can be given a time span and a lowest temperature (with Temperature focus, fitted below the expected turning point in 25 °C steps, 50 °F in °F); the axes don't move while you hover.

## Units

- Layers, aids, the floor and draggable points are always given in °C; `temperatureUnit` (`c`, default, or `f`) says what the axes, legend, hover and text alternative show. The chart converts at its door: a temperature × 1.8 + 32, a RoR (a difference) × 1.8 only, outputs untouched; a dragged point comes back in °C.
- In °F the temperature axis keeps the same span (32–482 °F, the 0–250 °C default) and grows in 100 °F steps; RoR shows at least 0–54 °F/min; hover shows a temperature whole (`Temperature 389 °F`) and RoR to 0.1 (`RoR 16.4 °F/min`).

## Header

- Title (`heading`) on the left, with an optional quiet control beside it (History's Show preheat: a `sm` ghost button, `heat-tint` while on); the legend on the right.

## Outputs strip

- A 96px band under the chart, same width, time axis and event markers (unlabelled there), 12px gap.
- Heater: `heat`, 2px step line. Fan: `air`, 2px step line. Left axis 0 / 50 / 100 %.
- A grey (`neutral`) line such as the drum's is drawn behind heater and fan, so a drum at a steady 100 % never hides the heater at 100 %; the legend still lists heater and fan first.
- **Compared roast** (History's Compare): its heater, fan and drum behind ours, in their own colours, dashed 4 4 and at 55 % opacity (like the projection), aligned at charge. A compared line names the line it goes with (`compareOf`): the legend gives it no entry of its own but its value after that line's on hover (`Heater 45% · compared 50%`, "compared" in `ink-muted`); one with no line of ours to go with (only the compared roaster had a drum) is listed on its own (`Compared drum`). The word is the layer's `compareLabel`, "compared" by default; the Roast screen's ghost uses "ghost" (`Temperature 172.2 °C · ghost 172.0 °C`, `RoR 14.3 °C/min · ghost 12.7 °C/min`). Where the compared line has no value at that time (before it starts, after it ends) the " · compared …" part is left out, never a dash.
- Steps change at the moment the output changed, so each change lines up with the curve above.
- Its time labels are the chart's; the strip shows none of its own.

## Hover

- Pointing at the chart or the strip draws one 1px dashed `ink-muted` line through both.
- The legends show the values there: the time first (`label`, semibold, `ink`), then each layer's value after its name in semibold `ink` (`Temperature 198.4 °C`); a dash where a layer has no value. Leaving brings back what it showed before.
- **Latest values** (`showLatest`, the live Roast screen from Preheat to Cooling): when not hovering, the legends show each layer's value at the live temperature's last reading, without a time (it's now), in the same style; a layer that has ended (RoR after drop, a ghost past its drop) or has no point yet shows a dash. They change with each reading, not each frame. Without it (History, the profile editor), names only.

## Rules

- Legend above the chart, always, listing every line (strip lines too; aids are not listed), each name after a LineSwatch of its line. Axis labels `label` in `ink-muted`; time in minutes.
- Each layer is a pluggable ChartLayer: a line, or an aid (`now-line`, `projection`, `phase-bands`, `time-span`, `level-line`); a roaster with extra probes adds layers, not chart code. A line on the `output` axis goes to the strip.
- Built with uPlot in the app; this preview is static SVG. Tests swap the drawing for a fake through `PlotEngineProvider` (jsdom has no canvas), never by mocking modules.
