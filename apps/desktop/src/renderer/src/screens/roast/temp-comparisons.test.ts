import { describe, expect, it } from 'vitest';
import { ghostComparison, planComparison } from './temp-comparisons';

describe('planComparison', () => {
  it('signs it with a real minus, and says it as a sentence', () => {
    expect(planComparison(1.2, 'c')).toEqual({
      source: 'plan',
      value: '+1 °C',
      spoken: '1 °C above plan',
    });
    expect(planComparison(-3.6, 'c')).toMatchObject({ value: '−4 °C', spoken: '4 °C below plan' });
    expect(planComparison(0.3, 'c')).toMatchObject({ value: '0 °C', spoken: 'On plan' });
  });

  it('shows a dash before the turning point, keeping its place', () => {
    expect(planComparison(undefined, 'c')).toMatchObject({ source: 'plan', value: '–' });
  });

  it('says it in °F as a difference, never + 32', () => {
    expect(planComparison(-4, 'f')).toMatchObject({ value: '−7 °F' });
    expect(planComparison(0.2, 'f')).toMatchObject({ value: '0 °F', spoken: 'On plan' });
  });
});

describe('ghostComparison', () => {
  it('gives the difference and the time ahead (+) or behind (−), spelled out for readers', () => {
    expect(ghostComparison({ deltaC: 3.2, aheadS: 41 }, 'c')).toEqual({
      source: 'ghost',
      value: '+3 °C · +0:41',
      spoken: '3 °C above ghost, 0:41 ahead',
    });
    expect(ghostComparison({ deltaC: -1.6, aheadS: -75 }, 'c')).toMatchObject({
      value: '−2 °C · −1:15',
      spoken: '2 °C below ghost, 1:15 behind',
    });
    expect(ghostComparison({ deltaC: 0, aheadS: 0.2 }, 'c')).toMatchObject({
      value: '0 °C · 0:00',
      spoken: 'Level with ghost, at the same time',
    });
  });

  it('has no time when the ghost never got there', () => {
    expect(ghostComparison({ deltaC: 5, aheadS: undefined }, 'c')).toMatchObject({
      value: '+5 °C',
      spoken: '5 °C above ghost',
    });
  });

  it('says it in °F as a difference, never + 32', () => {
    expect(ghostComparison({ deltaC: 3.2, aheadS: 12 }, 'f')).toMatchObject({
      value: '+6 °F · +0:12',
    });
    expect(ghostComparison({ deltaC: -0.2, aheadS: undefined }, 'f')).toMatchObject({
      value: '0 °F',
    });
  });
});
