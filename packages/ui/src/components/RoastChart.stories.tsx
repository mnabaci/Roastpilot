import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { RoastChart } from './RoastChart';
import type { ChartAid, LineLayer } from './roast-chart/chart-layer';

/** A plausible Skywalker roast: charge at 180 °C, turnaround near 1:40, first crack at 8:00. */
const seconds = Array.from({ length: 571 }, (_, i) => i - 60);
const temp = (t: number) =>
  t < 0 ? 175 + t / 12 : t < 100 ? 180 - 0.7 * t + 0.0035 * t * t : 115 + (t - 100) * 0.17;
const temperature: LineLayer = {
  id: 'bt',
  label: 'Temperature',
  axis: 'temperature',
  tone: 'heat',
  width: 3.5,
  points: seconds.map((t) => ({ t, v: temp(t) })),
};
const ror: LineLayer = {
  id: 'ror',
  label: 'RoR',
  axis: 'ror',
  tone: 'air',
  width: 2,
  points: seconds.filter((t) => t > 30).map((t) => ({ t, v: Math.max(0, 18 - t / 40) })),
};

/** Heater 100 % until 3:00, then 80, 60 after first crack; fan 30 → 50 → 70. */
const step = (
  id: string,
  label: string,
  tone: 'heat' | 'air',
  changes: [number, number][],
): LineLayer => ({
  id,
  label,
  axis: 'output',
  tone,
  width: 2,
  step: true,
  points: seconds.map((t) => ({
    t,
    v: changes.filter(([at]) => at <= t).at(-1)?.[1] ?? 0,
  })),
});
const heater = step('heater', 'Heater', 'heat', [
  [-60, 100],
  [180, 80],
  [480, 60],
]);
const fan = step('fan', 'Fan', 'air', [
  [-60, 30],
  [240, 50],
  [420, 70],
]);

const meta = {
  title: 'Data/RoastChart',
  component: RoastChart,
  args: {
    title: 'Roast curve',
    layers: [temperature, ror, heater, fan],
    markers: [
      { id: 'charge', label: 'Charge', t: 0, tone: 'ink' },
      { id: 'fc', label: 'First crack', t: 480, tone: 'ink' },
    ],
  },
} satisfies Meta<typeof RoastChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Live: Story = {};
export const BeforeCharge: Story = {
  args: { layers: [{ ...temperature, points: temperature.points.slice(0, 40) }], markers: [] },
};
export const NoReadings: Story = {
  args: { layers: [{ ...temperature, points: [] }], markers: [] },
};
export const WithoutOutputs: Story = { args: { layers: [temperature, ror] } };

/** During a roast (docs/spec/ui.md, Chart): now is the last reading, 8:30. */
const NOW_S = 510;
const nowLine: ChartAid = { kind: 'now-line', id: 'now', t: NOW_S };
const projection: ChartAid = {
  kind: 'projection',
  id: 'projection',
  axis: 'temperature',
  tone: 'heat',
  // 2:00 at the last RoR, 5.3 °C/min.
  points: [
    { t: NOW_S, v: temp(NOW_S) },
    { t: NOW_S + 120, v: temp(NOW_S) + 5.25 * 2 },
  ],
};
const phaseBands: ChartAid = {
  kind: 'phase-bands',
  id: 'phases',
  bands: [
    { label: 'Drying', toC: 150 },
    { label: 'Maillard', fromC: 150, toC: 192 },
    { label: 'Development', fromC: 192 },
  ],
};
const roastWindow = { fromS: -30, toS: 736 };
const roasting = { timeWindow: roastWindow, temperatureFloorC: 75 };

/** Everything on, as a roast shows it by default. */
export const DuringARoast: Story = {
  args: { ...roasting, layers: [phaseBands, temperature, ror, heater, fan, projection, nowLine] },
};
export const DuringARoastLight: Story = {
  ...DuringARoast,
  globals: { theme: 'Light' },
};
/** The live Roast screen: without hovering, the legends show the latest values (showLatest). */
export const LatestValues: Story = {
  args: { ...DuringARoast.args, showLatest: true },
};
export const LatestValuesLight: Story = { ...LatestValues, globals: { theme: 'Light' } };
/**
 * A ghost behind: its values follow today's in the legend ("· ghost"), its moments are ticks at
 * the top edge, named on hover. It runs 20 s behind and ends at 8:30.
 */
const ghostOf = (layer: LineLayer, label: string): LineLayer => ({
  ...layer,
  id: `ghost-${layer.id}`,
  label,
  tone: 'ghost',
  width: layer.axis === 'ror' ? 1.5 : 2,
  compareOf: layer.id,
  compareLabel: 'ghost',
  points: layer.points.filter((p) => p.t >= 0 && p.t <= 490).map((p) => ({ t: p.t + 20, v: p.v })),
});
export const WithGhost: Story = {
  args: {
    ...LatestValues.args,
    layers: [
      ghostOf(temperature, 'Ghost'),
      ghostOf(ror, 'Ghost RoR'),
      ...(LatestValues.args?.layers ?? []),
    ],
    markers: [
      { id: 'charge', label: 'Charge', t: 0, tone: 'ink' },
      { id: 'fc', label: 'First crack', t: 480, tone: 'ink' },
      { id: 'ghost-dry-end', label: 'Ghost dry end', t: 290, tone: 'ghost' },
      { id: 'ghost-first-crack', label: 'Ghost FC', t: 500, tone: 'ghost' },
    ],
  },
};
export const WithGhostLight: Story = { ...WithGhost, globals: { theme: 'Light' } };
export const LatestValuesFahrenheit: Story = {
  args: { ...LatestValues.args, temperatureUnit: 'f', temperatureFloorC: (150 - 32) / 1.8 },
};
export const PhaseBands: Story = {
  args: { ...roasting, layers: [phaseBands, temperature, ror] },
};
export const PhaseBandsLight: Story = { ...PhaseBands, globals: { theme: 'Light' } };
export const Projection: Story = {
  args: { ...roasting, layers: [temperature, ror, projection] },
};
export const ProjectionLight: Story = { ...Projection, globals: { theme: 'Light' } };
export const NowLine: Story = {
  args: { ...roasting, layers: [temperature, ror, heater, fan, nowLine] },
};
export const NowLineLight: Story = { ...NowLine, globals: { theme: 'Light' } };
/** History's Roast report pointing at a finding: a stall from 6:10, and a moment at 9:00. */
export const TimeSpan: Story = {
  args: {
    ...roasting,
    layers: [
      { kind: 'time-span', id: 'stall', fromS: 370, toS: 440 },
      { kind: 'time-span', id: 'moment', fromS: 540, toS: 540 },
      temperature,
      ror,
      heater,
      fan,
    ],
  },
};
export const TimeSpanLight: Story = { ...TimeSpan, globals: { theme: 'Light' } };

/** The Profiles preview's BT cap: a faint dashed line named with its value at its right end. */
const cap: ChartAid = { kind: 'level-line', id: 'cap', label: 'Cap', c: 212 };
export const LevelLine: Story = {
  args: { ...roasting, layers: [phaseBands, temperature, ror, cap] },
};
export const LevelLineLight: Story = { ...LevelLine, globals: { theme: 'Light' } };
/** The same roast in °F: data still given in °C, axes, legend and hover in °F (100 °F steps). */
export const Fahrenheit: Story = {
  args: {
    ...roasting,
    // The fitted floor in °F: 150 °F, a multiple of 50 °F.
    temperatureFloorC: (150 - 32) / 1.8,
    temperatureUnit: 'f',
    layers: [phaseBands, temperature, ror, heater, fan, projection, nowLine],
  },
};
export const FahrenheitLight: Story = { ...Fahrenheit, globals: { theme: 'Light' } };
/** Temperature focus on, the other aids off: the axis fitted to a 92 °C turning point, 75–250 °C. */
export const TemperatureFocus: Story = { args: { ...roasting, layers: [temperature, ror] } };
export const TemperatureFocusLight: Story = { ...TemperatureFocus, globals: { theme: 'Light' } };
/** The same roast with every aid off: the whole recording, 0–250 °C. */
export const AidsOff: Story = { args: { layers: [temperature, ror, heater, fan] } };

function DraggablePlan() {
  const [points, setPoints] = useState([
    { t: 90, v: 100 },
    { t: 300, v: 150 },
    { t: 600, v: 200 },
  ]);
  const plan: LineLayer = {
    id: 'plan',
    label: 'Plan',
    axis: 'temperature',
    tone: 'target',
    width: 2,
    dash: [6, 6],
    points: [{ t: 0, v: 180 }, ...points],
  };
  return (
    <RoastChart
      title="Preview"
      height={280}
      layers={[plan]}
      drag={{
        points,
        onMove: (index, to) => {
          setPoints(points.map((point, i) => (i === index ? to : point)));
        },
      }}
    />
  );
}

export const DraggablePoints: Story = { render: () => <DraggablePlan /> };
