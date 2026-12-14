import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LineSwatch } from './LineSwatch';

describe('LineSwatch', () => {
  it('is decoration only, hidden from screen readers', () => {
    const { container } = render(<LineSwatch tone="ghost" />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws a solid line, or a dashed one like the plan', () => {
    const { container } = render(
      <>
        <LineSwatch tone="ghost" />
        <LineSwatch tone="target" dashed />
      </>,
    );
    const [solid, dashed] = [...container.children];
    expect(solid).toHaveAttribute('data-line', 'solid');
    expect(dashed).toHaveAttribute('data-line', 'dashed');
  });
});
