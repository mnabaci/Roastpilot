import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TempComparisons } from './TempComparisons';
import { ghostComparison, planComparison } from './temp-comparisons';

const plan = planComparison(1.2, 'c');
const ghost = ghostComparison({ deltaC: 3.2, aheadS: 41 }, 'c');

/** One item, to look inside. */
function item(index: number) {
  const found = screen.getAllByRole('listitem')[index];
  if (!found) throw new Error(`No item ${String(index)}`);
  return within(found);
}

/** Each item's visible text, in order. */
const shown = () => screen.getAllByRole('listitem').map((item) => item.textContent);

describe('TempComparisons', () => {
  it('shows the plan first, then the ghost, each named and read as a sentence', () => {
    render(<TempComparisons items={[plan, ghost]} />);
    const first = item(0);
    expect(first.getByText('Plan')).toBeInTheDocument();
    expect(first.getByText('+1 °C')).toBeInTheDocument();
    expect(first.getByText('1 °C above plan')).toBeInTheDocument();
    const second = item(1);
    expect(second.getByText('Ghost')).toBeInTheDocument();
    expect(second.getByText('+3 °C · +0:41')).toBeInTheDocument();
    expect(second.getByText('3 °C above ghost, 0:41 ahead')).toBeInTheDocument();
  });

  it('marks the plan with a dashed swatch and the ghost with a solid one, hidden from readers', () => {
    const { container } = render(<TempComparisons items={[plan, ghost]} />);
    const swatches = [...container.querySelectorAll('[aria-hidden="true"][data-line]')];
    expect(swatches.map((s) => s.getAttribute('data-line'))).toEqual(['dashed', 'solid']);
  });

  it('keeps the plan in its place with a dash before its turning point', () => {
    render(<TempComparisons items={[planComparison(undefined, 'c'), ghost]} />);
    expect(shown()[0]).toMatch(/^Plan–/);
    expect(screen.getByText('+3 °C · +0:41')).toBeInTheDocument();
  });

  it('shows only the ghost when there is no plan', () => {
    render(<TempComparisons items={[ghost]} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.queryByText('Plan')).toBeNull();
    expect(screen.getByText('Ghost')).toBeInTheDocument();
  });

  it('shows only the plan when no ghost is picked', () => {
    render(<TempComparisons items={[plan]} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.queryByText('Ghost')).toBeNull();
    expect(screen.getByText('+1 °C')).toBeInTheDocument();
  });
});
