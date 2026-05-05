# frontend-v2-ui-controls Specification

## Purpose

Define expected behavior for frontend-v2 UI control components that affect filtering and display, ensuring predictable user interactions.

## ADDED Requirements

### Requirement: The price range slider SHALL prevent thumb crossover

The dual-thumb price range slider SHALL ensure the lower bound (first thumb) is always ≤ the upper bound (second thumb). When a user drags one thumb past the other, the positions SHALL be swapped rather than allowing crossover.

#### Scenario: User drags lower bound past upper bound

- **WHEN** a user drags the left (lower bound) thumb to a value greater than the right (upper bound) thumb's current value
- **THEN** the slider snaps the left thumb back to a position ≤ the right thumb, preserving the right thumb's position

#### Scenario: User drags upper bound below lower bound

- **WHEN** a user drags the right (upper bound) thumb to a value less than the left (lower bound) thumb's current value
- **THEN** the slider swaps positions so the right thumb remains ≥ the left thumb, preserving the left thumb's position

### Requirement: The price range slider SHALL enforce a minimum gap between thumbs

The dual-thumb price range slider SHALL maintain a minimum gap equal to the configured `step` value between the two thumbs. When the gap shrinks below `step`, the upper thumb SHALL be nudged forward to restore the minimum gap.

#### Scenario: Thumbs are within one step of each other

- **WHEN** the difference between the upper and lower thumb values is less than `step` (e.g., $50 when step = $100)
- **THEN** the upper thumb is adjusted forward so the gap equals `step` (e.g., lower = $2000, upper = $2100)

#### Scenario: Thumbs have sufficient gap

- **WHEN** the difference between the upper and lower thumb values is ≥ `step`
- **THEN** both thumbs retain their current positions without adjustment
