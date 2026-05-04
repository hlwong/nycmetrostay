## Why

The project has shifted from a broad rental-analysis concept into a personal apartment comparison tool for one or two users. The requirements now need to center on address-first intake, configurable apartment preferences, low-cost listing enrichment, and a formal pre-tour score that helps rank apartments without pretending every piece of neighborhood data is equally strong.

## What Changes

- Reframe the application around a personal apartment comparison workflow instead of marketplace-style discovery or generalized neighborhood analytics.
- Introduce an address-first intake model with optional listing URL attachment and optional vendor enrichment for listing facts, using explicit manual refresh instead of background syncing.
- Introduce configurable apartment search preferences for budget, square footage, bedrooms, bathrooms, and building features with importance modes such as must-have, nice-to-have, and don't-care.
- Replace the previous scoring direction with a formal `Search Fit Score` that combines `Location Fit` and `Apartment Spec Fit`.
- Introduce an optional post-tour review adjustment that can move apartments up or down from their pre-tour baseline without replacing the original score.
- Define configurable POI display, with stronger categories supporting interpretation and weaker categories such as bodegas and general shopping remaining context-only.
- Keep the comparison board as the primary visual interface and preserve manual review, notes, tags, warnings, and workflow status as first-class parts of the decision process.
- Explicitly target desktop browser use in Safari and Chrome rather than mobile-first or small-screen workflows.

## Capabilities

### New Capabilities
- `address-first-apartment-intake`: Defines address-first apartment creation, optional listing URL provenance, vendor enrichment review, and normalized apartment records.
- `apartment-search-preferences`: Defines configurable apartment preference inputs for numeric ranges, feature importance, and POI radius.
- `apartment-search-fit-scoring`: Defines the formal `Search Fit Score`, optional `Review Adjustment`, `Final Decision Score`, context-only POI handling, and confidence behavior.
- `apartment-comparison-workbench`: Defines the side-by-side comparison experience, manual review inputs, workflow states, and comparison-oriented editing experience.

### Modified Capabilities

None.

## Impact

- Planned backend intake, normalization, caching, enrichment, and scoring logic.
- Planned frontend-v2 comparison board, add/edit flow, and import-review experience.
- External integrations with geocoding, routing, transit, POI, and optional listing-vendor APIs.
- Local data storage for apartment records, cached enrichments, user preferences, and workflow state.
