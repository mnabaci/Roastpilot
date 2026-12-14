import type { Meta, StoryObj } from '@storybook/react-vite';
import { LineSwatch } from './LineSwatch';

const meta = {
  title: 'Data/LineSwatch',
  component: LineSwatch,
  args: { tone: 'ghost' },
} satisfies Meta<typeof LineSwatch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ghost: Story = {};
export const Plan: Story = { args: { tone: 'target', dashed: true } };
export const LiveTemperature: Story = { args: { tone: 'heat', thick: true } };

/** As the temperature card marks its comparisons: swatch, name, then the value. */
export const BesideAValue: Story = {
  render: () => (
    <ul className="flex flex-wrap gap-x-4 text-label text-ink-muted">
      <li className="flex items-center gap-1.5">
        <LineSwatch tone="target" dashed />
        Plan <span className="font-semibold text-ink tabular-nums">+1 °C</span>
      </li>
      <li className="flex items-center gap-1.5">
        <LineSwatch tone="ghost" />
        Ghost <span className="font-semibold text-ink tabular-nums">+3 °C · +0:41</span>
      </li>
    </ul>
  ),
};
