## Context

The header `SectionCards` component displays 5 metric groups (Listings, Median Rent, Best Score, Selected, Workspace Status) with badges that look interactive but aren't. The "Best Score" uses `searchFitScore` which produces incorrect values vs the spec-mandated `finalDecisionScore`. Compare mode is hidden inside the DataTable overlay — users must check table rows to compare.

This change addresses the HEADER-LEVEL concerns only. Comparison dialog redesign belongs in a separate change (`fix-comparison-surfaces`).

## Goals / Non-Goals

**Goals:**
- Fix Best Score to use `finalDecisionScore`
- Create `getStatusBadgeVariant()` utility shared with other changes
- Make header metrics layout less cluttered, badges less misleading
- Add dedicated compare board navigation button

**Non-Goals:**
- CompareSheet redesign (delta comparison, visual distinction) → `fix-comparison-surfaces`
- ApartmentDetailsDialog changes → `fix-comparison-surfaces`
- Surface unused fields → `fix-comparison-surfaces`
- Adding tooltips → `fix-accessibility-system-polish`

## Decisions

### D1: Best Score: searchFitScore → finalDecisionScore

The `section-cards.tsx` computes `Math.max(...apartments.map(a => a.searchFitScore))`. Change to use `a.finalDecisionScore`.

### D2: getStatusBadgeVariant utility

Create `src/lib/status-utils.ts`:
```ts
export function getStatusBadgeVariant(status: WorkflowStatus): string {
  // new=gray, maybe=yellow, toured=blue, shortlist=green, rejected=red
}
```
This utility is imported by Ch 3b and potentially other changes.

### D3: SectionCards: remove non-actionable badges, group metrics

- Read-only metrics (no badges): Listings count, Median Rent, Best Score, Workspace Status
- Action buttons (outline): Scan, Focus — rendered as actual buttons with click handlers, or removed if no handler exists
- Remove CSS hover transitions from non-actionable badges (N1)

### D4: Compare navigation: "Compare (N)" button in header

Add a `CompareSheet` trigger button to the section-cards header row. Shows count "Compare (N)". Disabled when compare set is empty. Opens CompareSheet directly.

## Risks / Trade-offs

- **Status badge colors may not meet WCAG**: Test with chosen shadcn badge variants.
- **Removing badges reduces information density**: Labels ("Listings: 2", "Best Score: 71") are self-explanatory.
