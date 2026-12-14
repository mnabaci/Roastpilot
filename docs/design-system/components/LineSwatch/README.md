# LineSwatch

A short sample of a chart line: what the RoastChart legend shows before each name, and what marks a value that belongs to a line elsewhere, such as the temperature card's plan and ghost comparisons. The same piece in both places, so a swatch always matches its line.

## Anatomy

- 18px wide, in the line's colour (`tone`: `heat`, `air`, `env`, `neutral` (`ink-muted`), `target`, `ghost`).
- **Solid:** 2px high; 3px (`thick`) for the live temperature's heavier stroke.
- **Dashed** (`dashed`): a 2px dashed top border, like the plan.
- Vertically centred on the text beside it, 6px (`space-1.5`) before the name.

## Rules

- Decoration only: hidden from screen readers. The name or sentence beside it says what it is.
- Only beside the name of a line that is on the chart, in that line's tone and style: never as a status dot or a bullet.
