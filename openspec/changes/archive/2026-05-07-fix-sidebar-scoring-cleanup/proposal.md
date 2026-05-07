## Why

The scoring config panel consumes excessive sidebar space with all fields expanded by default, pushing "Commute Destination" below the fold. Feature importance labels ("Must Have", "Nice to Have") mislead users into thinking they are hard filters rather than scoring weights. The sort dropdown is buried in the sidebar and inaccessible to screen readers. The search field promises neighborhood search but only checks address fields. The bedroom filter "2BR" actually means "2BR+" with no label indication.

## What Changes

- Collapse scoring config sections (Budget, Bedrooms/Bathrooms, Sqft) by default so Commute Destination is visible without scrolling.
- Rename feature importance labels: "Must Have" → "Required", "Nice to Have" → "Preferred", "Don't Care" stays.
- Fix `matchesSearch()` in `useWorkspaceFilters` to also search `addressNormalized` for neighborhood names (already required by spec).
- Clarify bedroom filter label: "2BR" → "2BR+" or add a tooltip explaining inclusive behavior.
- Add accessible labels to spinbuttons: each `<input type="number">` gets a `<label htmlFor>` or `aria-labelledby` association.
- Verify `Combobox` sort dropdown works with keyboard navigation.

## Capabilities

### New Capabilities

None — this change fixes bugs and implements already-specified behavior in `scoring-config-panel` and `apartment-search-preferences`.

### Modified Capabilities

- `scoring-config-panel`: Feature importance labels SHALL use "Required", "Preferred", and "Don't Care" terminology. Scoring config sections SHALL collapse by default so Commute Destination is visible.
- `apartment-search-preferences`: _(Implementation fix — spec already requires neighborhood search, but code does not implement it.)_

## Impact

- `frontend-v2/src/components/ScoringConfigPanel.tsx` — collapse sections, rename labels, add spinbutton associations.
- `frontend-v2/src/components/app-sidebar.tsx` — search placeholder text, sort dropdown aria.
- `frontend-v2/src/lib/useWorkspaceFilters.ts` — fix matchesSearch to include neighborhood search, update matchesBedrooms label.
