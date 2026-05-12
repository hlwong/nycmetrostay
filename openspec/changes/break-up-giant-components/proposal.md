## Why

Six React components exceed 350 lines, with `MapViewport` at 1,103 lines and `App.tsx` at 728. react-doctor reports 33 warnings — half cascading from oversized components that pack too many concerns. Breaking these into focused leaf components resolves ~16 warnings naturally (cascading setState, derived state, effect abuse) and creates the right-sized units for independently fixing the remaining 17.

## What Changes

- Extract shared formatters and constants duplicated across 5+ files (`formatRent`, `formatBedrooms`, `extractBorough`, `POI_COLORS`, `CATEGORY_LABELS`) into `src/lib/` modules
- Break `MapViewport` (1,103 lines) into: map container, zoom/center controls, POI circle markers, comparison fit effect, selection sync — each 50-150 lines
- Break `AddApartmentSheet` (894 lines) into: view form, edit/create form with refresh logic
- Break `App.tsx` (728 lines) into: layout shell, handler hooks, loading/error states — reduce 13 useState to useReducer where related
- Break `apartment-data-table` (611 lines) into: column definitions, sort headers, action bar
- Break `ApartmentDetailsDialog` (508 lines) into: scoring display, transit info, property details sections
- Break `ScoringConfigPanel` (353 lines, borderline) — already well-structured with independent sections, so focus is on deprecation warnings only (useRef for loading, no cascading setState)
- All existing behavior, props contracts, and test expectations preserved — pure restructuring

## Capabilities

### New Capabilities

- `shared-formatting-utilities`: Centralized formatRent, formatBedrooms, extractBorough, and POI color/icon constants extracted from duplicated definitions across 5+ components

### Modified Capabilities

None. This is a pure refactoring — no requirement changes, no behavioral changes. All existing spec requirements remain satisfied by the restructured components.

## Impact

- Extract to `src/lib/`: `formatting.ts` (formatRent, formatBedrooms, extractBorough), `poi-constants.ts` (POI_COLORS, CATEGORY_LABELS, POI_ICONS, getPOIColor)
- Break into `src/components/map/`: `MapCenterController.tsx`, `MapComparisonFitEffect.tsx`, `MapSelectionSync.tsx`, `POICircleMarker.tsx`, `MapZoomTracker.tsx`, `MapEmptySpaceHandler.tsx`
- Break into `src/components/workspace/`: `ApartmentViewForm.tsx`, `ApartmentEditorForm.tsx` (refactor from AddApartmentSheet, then sub-split EditorForm: address validation + refresh polling + form sections)
- Refactor `App.tsx` → extract `useWorkspaceHandlers.ts`, `LoadingBanner.tsx`, `ErrorBanner.tsx` to separate files
- Refactor `apartment-data-table.tsx` → extract `table-columns.tsx`, `SortHeader.tsx`
- Refactor `ApartmentDetailsDialog.tsx` → first extract JSX blocks into named function components inline, then extract those to files as `ApartmentScoringSection.tsx`, `ApartmentTransitSection.tsx`
- Minor: `ScoringConfigPanel.tsx` — useState→useRef for loading, useEffect→useReducer for setState cascade
- No new npm dependencies, no API changes, no backend changes
