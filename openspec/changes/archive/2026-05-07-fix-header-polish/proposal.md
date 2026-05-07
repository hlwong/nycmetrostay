## Why

The header section cards show confusing badges styled like buttons with hover transitions despite being non-interactive. The "Best Score" metric uses `searchFitScore` instead of `finalDecisionScore` (showing incorrect values). Workflow status badges lack color despite being specified in the workbench spec. Compare mode is only accessible via a button buried inside the DataTable overlay — no persistent navigation.

## What Changes

- Fix "Best Score" to use `finalDecisionScore` in section-cards header.
- Create `getStatusBadgeVariant()` utility mapping workflow statuses to badge colors: new=gray, maybe=yellow, toured=blue, shortlist=green, rejected=red.
- Restructure SectionCards: remove non-actionable badges ("Live", "Match"), remove hover transitions from non-interactive badges, make "Scan"/"Focus" actual buttons or remove them.
- Add persistent "Compare (N)" button to section-cards header, opening CompareSheet directly.

## Capabilities

### New Capabilities

None — this change fixes bugs and implements already-specified behavior in `apartment-comparison-workbench`.

### Modified Capabilities

- `apartment-comparison-workbench`: The header "Best Score" metric SHALL display `finalDecisionScore`. Workflow status badges SHALL render with distinct colors per status.

## Impact

- `frontend-v2/src/components/section-cards.tsx` — restructure header layout, fix score field, remove non-actionable badges, add compare navigation button.
- `frontend-v2/src/lib/status-utils.ts` — new utility: `getStatusBadgeVariant()`.
- `frontend-v2/src/App.tsx` — wire Compare button to CompareSheet.
