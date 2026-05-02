## ADDED Requirements

### Requirement: Drawer dismisses on backdrop click

The apartment drawer SHALL be dismissed when the user clicks anywhere outside the drawer panel (on the dark backdrop overlay). Clicking inside the drawer panel must not trigger dismissal.

#### Scenario: User clicks backdrop to close drawer
- **WHEN** the apartment drawer is open and the user clicks on the dark backdrop area outside the drawer panel
- **THEN** the drawer closes and the main board view is restored

#### Scenario: User clicks inside drawer — no dismissal
- **WHEN** the apartment drawer is open and the user clicks anywhere within the drawer panel content area
- **THEN** the drawer remains open (no accidental close)

### Requirement: Drawer dismisses on Escape key

The apartment drawer SHALL be dismissed when the user presses the Escape key while the drawer is focused or has focus inside it.

#### Scenario: User presses Escape to close drawer
- **WHEN** the apartment drawer is open and the user presses the Escape key
- **THEN** the drawer closes and focus returns to the element that triggered opening the drawer (or to the first interactive board element)

#### Scenario: Escape has no effect when drawer is already closed
- **WHEN** no drawer is open and the user presses the Escape key
- **THEN** nothing happens (no unexpected behavior on the board)
