import type { Meta, StoryObj } from '@storybook/react-vite';
import { LineSwatch } from './LineSwatch';
import { StatCard } from './StatCard';

const meta = {
  title: 'Data/StatCard',
  component: StatCard,
  args: { label: 'Temperature', value: 198, unit: '°C', context: 'Target 196 °C', tone: 'heat' },
  argTypes: { tone: { control: 'inline-radio', options: ['heat', 'air', 'env', 'ink'] } },
  decorators: [
    (Story) => (
      <div className="max-w-xs">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StatCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Temperature: Story = {};
export const RateOfRise: Story = {
  args: { label: 'Rate of rise', value: '8.6', unit: '°C/min', context: 'Last 30 s', tone: 'air' },
};
export const Development: Story = {
  args: {
    label: 'Development',
    value: '1:12',
    unit: undefined,
    context: '12% of roast',
    tone: 'ink',
  },
};
/** On a roaster with an ET probe: ET beside the temperature's label. */
export const TemperatureWithEt: Story = {
  args: { secondary: { label: 'ET', value: '212.4', unit: '°C', tone: 'env' } },
};
/** Mid-roast with a plan and a ghost: each comparison marked like its line on the chart. */
export const TemperatureComparisons: Story = {
  args: {
    secondary: { label: 'ET', value: '212.4', tone: 'env' },
    context: (
      <ul className="flex flex-wrap gap-x-4 gap-y-0.5">
        <li className="flex items-center gap-1.5 whitespace-nowrap">
          <LineSwatch tone="target" dashed />
          Plan <span className="font-semibold text-ink tabular-nums">+1 °C</span>
        </li>
        <li className="flex items-center gap-1.5 whitespace-nowrap">
          <LineSwatch tone="ghost" />
          Ghost <span className="font-semibold text-ink tabular-nums">+3 °C · +0:41</span>
        </li>
      </ul>
    ),
  },
};
export const EtNotYetRead: Story = {
  args: { secondary: { label: 'ET', value: undefined, unit: '°C', tone: 'env' } },
};
export const NoValueYet: Story = {
  args: { label: 'Rate of rise', value: null, unit: '°C/min', context: 'Last 30 s', tone: 'air' },
};
/** One of a board's inputs on the Roasters page: a small tile inside a card. */
export const Compact: Story = {
  args: { label: 'TC1', value: '24.6', unit: '°C', context: 'BT', tone: 'heat', size: 'compact' },
  decorators: [
    (Story) => (
      <div className="max-w-40 rounded-xl bg-surface p-4">
        <Story />
      </div>
    ),
  ],
};
