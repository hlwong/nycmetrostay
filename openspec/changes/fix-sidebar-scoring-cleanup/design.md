## Context

The sidebar has three concerns that interact poorly: (1) the ScoringConfigPanel with ~15 controls is fully expanded, (2) the filter hooks (`useWorkspaceFilters`) have implementation gaps vs their spec, and (3) UI controls (sort dropdown, spinbuttons) lack accessibility affordances.

The scoring config uses Radix Accordion for some sections but not for sub-groups within the config panel itself.

## Goals / Non-Goals

**Goals:**
- Scoring config sections collapse by default
- Commute Destination visible without scrolling
- Feature importance labels changed to non-misleading terms
- matchesSearch searches addressNormalized (neighborhood names) per spec
- 2BR filter label clarifies inclusive behavior
- Spinbuttons have associated labels

**Non-Goals:**
- Redesigning the sidebar layout (keep within current structure)
- Adding new filter dimensions
- Moving sort dropdown out of sidebar (that's a larger UX decision)
- Adding tooltips (Ch 6)

## Decisions

### D1: ScoringConfigPanel — Radix Accordion for sub-sections

Wrap Budget, Bedrooms/Bathrooms, Sqft, and Feature Importance into collapse-able `<AccordionItem>` sections within the scoring config. Default: all collapsed except Feature Importance (the most-used section). Commute Destination always visible at the bottom.

**Alternative:** Use a single scrollable panel with CSS overflow. Rejected — doesn't solve the "Commute hidden below fold" problem.

### D2: Label rename — "Required" / "Preferred" / "Don't Care"

The backend uses `must_have`, `nice_to_have`, `dont_care` as internal enum values. The frontend display labels change to:
- `must_have` → "Required" (was "Must Have")
- `nice_to_have` → "Preferred" (was "Nice to Have")
- `dont_care` → "Don't Care" (unchanged)

The internal values sent to the API remain unchanged. Only the UI label text changes.

### D3: matchesSearch — search addressNormalized too

Current: `addressInput.lowerCase().includes(queryLower)` and `addressNormalized.lowerCase().includes(queryLower)`.

The spec says "filters against address, neighborhood, and building name." The code already checks `addressNormalized` (which contains neighborhood/borough info), so the fix is to ensure the function properly matches neighborhood names like "Upper West Side" as substrings of `addressNormalized`. If `addressNormalized` already contains "Manhattan, NY" or the full normalized address, this may need a separate check against the borough/neighborhood component.

### D4: Bedroom filter label — "2BR+"

Change the radio label from "2BR" to "2BR+". The filter logic (`bedrooms >= 2`) is correct per intent — the UI just needs to communicate the inclusive behavior.

### D5: Spinbutton labels — htmlFor association

Each `<input type="number">` in `ScoringConfigPanel` gets a `<label htmlFor={id}>` with a unique `id`. If the existing label text is in a separate element, add `aria-labelledby` linking them.

## Risks / Trade-offs

- **Collapsing all sections by default**: Users may not discover Budget/Bedrooms filters. Mitigation: Feature Importance stays expanded (most-used), and the accordion state persists in the component (not reset on remount).
- **Label rename**: Users familiar with the old labels may be confused. This is a v1→v2 UI update with no existing user base, so this risk is minimal.
