# poi-marker-clustering Specification (Delta)

## MODIFIED Requirements

### Requirement: Cluster badges show per-category color

The system SHALL render cluster badges using each category's assigned color so the user can distinguish which POI type a cluster represents before expanding it.

#### Scenario: Dining cluster badge shows dining color

- **WHEN** a Dining cluster badge is rendered
- **THEN** the badge background uses the Dining color (`#f97316`, orange)

#### Scenario: Shopping cluster badge shows shopping color

- **WHEN** a Shopping cluster badge is rendered
- **THEN** the badge background uses the Shopping color (`#a855f7`, purple)

#### Scenario: Parks cluster badge shows parks color

- **WHEN** a Parks cluster badge is rendered
- **THEN** the badge background uses the Parks color (`#22c55e`, green)

#### Scenario: Healthcare cluster badge shows healthcare color

- **WHEN** a Healthcare cluster badge is rendered
- **THEN** the badge background uses the Healthcare color (`#ef4444`, red)

#### Scenario: Pharmacy cluster badge shows pharmacy color

- **WHEN** a Pharmacy cluster badge is rendered
- **THEN** the badge background uses the Pharmacy color (`#06b6d4`, cyan)

#### Scenario: Transit cluster badge shows transit color

- **WHEN** a Transit cluster badge is rendered
- **THEN** the badge background uses the Transit color (`#3b82f6`, blue)
