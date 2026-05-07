## Context

The header `SectionCards` component displays 5 metric groups (Listings, Median Rent, Best Score, Selected, Workspace Status) with badges that look interactive but aren't. The "Best Score" uses `searchFitScore` which produces incorrect values vs the spec-mandated `finalDecisionScore`.

`CompareSheet` and `ApartmentDetailsDialog` are near-identical in structure — both show address, rent, beds/baths/sqft, transit, score, amenities, and notes. The only difference is CompareSheet adds rank labels ("Selected" / "Alternative X"). Users cannot visually distinguish the comparison view from the detail view.

Workflow status badges use uniform styling despite the workbench spec requiring distinct colors (gray, yellow, blue, green, red).

## Goals / Non-Goals

**Goals:**
- Fix Best Score to use `finalDecisionScore`
- Implement status badge colors per existing spec
- Make header metrics layout less cluttered, badges less misleading
- Add delta comparison highlighting to CompareSheet
- Make CompareSheet visually distinct from DetailsDialog
- Add dedicated compare board navigation

**Non-Goals:**
- Changing the comparison data model or scoring algorithm
- Adding new sort dimensions
- Modifying the sidebar (Ch 4)
- Adding tooltips (Ch 6)

## Decisions

### D1: Best Score: searchFitScore → finalDecisionScore

The `section-cards.tsx` computes `Math.max(...apartments.map(a => a.searchFitScore))`. Change to use `a.finalDecisionScore`. Also audit `ApartmentDetailsDialog` and `CompareSheet` for the same pattern — they also use `searchFitScore` in score badges.

**Rationale:** The workbench spec requires `finalDecisionScore` as the primary score metric. `searchFitScore` is a component of `finalDecisionScore`, not the final user-facing value.

### D2: SectionCards: remove non-actionable badges, group metrics

Current: 5 groups each with a badge that looks clickable.  
New structure:
- **Read-only metrics** (no badges): Listings count, Median Rent, Best Score, Workspace Status
- **Action buttons** (outline): Scan, Focus — rendered as actual buttons with click handlers

If Scan and Focus have no handlers, they're removed instead of rendered as non-functional badges.

### D3: CompareSheet delta highlighting

Add visual indicators for:
- **Best value** (lowest rent) — green text or border
- **Best score** — bold text
- **Distinguishing amenities** — features unique to one apartment get highlighted; shared features render in subdued style

This transforms CompareSheet from "three identical detail cards" into a comparison tool.

### D4: Compare navigation: add to header or sidebar

Current: Compare button hidden inside DataTable.  
New: Add a "Compare (N)" button to the section-cards header row or to a persistent top-level control. When clicked, opens CompareSheet directly (no need to be inside DataTable). This decouples comparison from the DataTable overlay.

## Risks / Trade-offs

- **Status badge colors**: The existing spec mandates these colors but they've never been implemented. Risk: some colors may not meet WCAG contrast ratios. Mitigation: test with the chosen shadcn badge variants.
- **Header restructure**: Removing badges may reduce information density. Mitigation: the labels themselves ("Listings: 2", "Best Score: 71") are self-explanatory without badges.
