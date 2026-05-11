# scoring-popover Specification

## Purpose

Make scoring configuration accessible via a popover button in the filter bar, replacing the sidebar-based Scoring panel.

## ADDED Requirements

### Requirement: Scoring SHALL be accessible via popover button

The filter bar SHALL include a scoring button (sliders icon) that opens the `ScoringConfigPanel` in a popover. Scoring SHALL NOT appear in a sidebar or navigation menu.

#### Scenario: Scoring button opens popover

- **WHEN** the user clicks the scoring button in the filter bar
- **THEN** a popover SHALL open containing the `ScoringConfigPanel`
- **AND** the popover SHALL be dismissible by clicking outside or pressing Escape

#### Scenario: Scoring changes persist

- **WHEN** the user modifies scoring weights in the popover
- **THEN** the updated weights SHALL apply to apartment scores
- **AND** the changes SHALL persist across sessions

### Requirement: Scoring popover SHALL match filter popover visual style

The `ScoringConfigPanel` SHALL use the same flat layout style as the `FilterPopover`: sections separated by `<hr />` dividers, no inset card containers, and consistent typography (`text-muted-foreground text-xs uppercase tracking-wide` for section labels, `font-medium text-xs` for field labels).

#### Scenario: Scoring sections use divider-based layout

- **WHEN** the scoring popover is open
- **THEN** scoring sections (budget, bedrooms/bathrooms, square feet, feature importance) SHALL be separated by `<hr className="border-border/60" />` dividers
- **AND** no accordion or card wrapper SHALL visually inset the sections
