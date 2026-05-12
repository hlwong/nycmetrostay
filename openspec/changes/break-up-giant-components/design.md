## Context

Six React components exceed 350 lines, with the largest (`MapViewport`) at 1,103 lines. react-doctor flags them as "giant components" alongside cascading warnings: no-cascading-set-state (3), no-effect-event-handler (3), prefer-useReducer (2), no-derived-useState, no-derived-state-effect, and more. Additionally, `formatRent` (5 files), `formatBedrooms` (3 files), and `extractBorough` (4 files) are copy-pasted across components, and POI color/icon constants are file-local in `MapViewport`.

The root cause is **component scope**, not symptom-level fixes. Breaking components into focused units naturally removes the cascade — effects and state move to leaves where they belong. Extracting shared utilities eliminates duplication.

## Goals / Non-Goals

**Goals:**

- Every component < 250 lines after refactoring, with `ApartmentEditorForm` as an acknowledged exception (complex form; sub-split tasks extract refresh hook + form fields to reduce it but <250 not achievable without artificial boundaries)
- Shared formatters and constants extracted to `src/lib/` and imported from single sources
- All existing behavior, props contracts, and test expectations preserved
- `ScoringConfigPanel` deprecation warnings cleaned (useRef, no cascading setState)
- `App.tsx` useState count reduced from 13 via useReducer grouping where semantically related

**Non-Goals:**

- No behavioral changes — same rendering, same API calls, same user interactions
- No new npm dependencies
- No backend changes
- No test rewrites (tests may need import path updates but no logic changes)
- No new visual design or layout changes
- Not touching `ui/map.tsx` (1,534 lines) — it's a shadcn Leaflet wrapper with different concerns; out of scope for this change

## Decisions

### Decision 1: Extract vs. colocate utilities

**Chosen: Extract shared formatters to `src/lib/formatting.ts` and POI constants to `src/lib/poi-constants.ts`.**

Components that define these utilities file-locally will import from the shared module. The utility functions are pure (no React dependencies), making them trivial to extract and test independently.

_Alternatives:_

- Keep duplicated: Avoids import changes but continues the duplication problem. Rejected.
- Barrel export from `src/lib/index.ts`: Adds unnecessary indirection for 2 modules. Deferred until >5 shared modules exist.

### Decision 2: Component split strategy

**Chosen: Extract existing internal components to sibling files, then refactor the parent to compose them.** Each file follows a natural boundary already present in the code:

| Parent                             | New files                                                                                                                                         | Lines each |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `MapViewport.tsx` (1103)           | `MapCenterController.tsx`, `MapComparisonFitEffect.tsx`, `MapSelectionSync.tsx`, `MapZoomTracker.tsx`                                             | 50-100     |
| `AddApartmentSheet.tsx` (894)      | `ApartmentViewForm.tsx`, `ApartmentEditorForm.tsx` (then sub-split EditorForm: extract refresh hook + form fields)                                | 150-250    |
| `App.tsx` (728)                    | `useWorkspaceHandlers.ts`, move `LoadingBanner`, `ErrorBanner` to own files                                                                       | 50-100     |
| `apartment-data-table.tsx` (611)   | `table-columns.tsx`, `SortHeader.tsx`                                                                                                             | 100-150    |
| `ApartmentDetailsDialog.tsx` (508) | First define `ApartmentScoringSection` and `ApartmentTransitSection` as named function components from existing JSX blocks, then extract to files | 80-120     |

The existing internal helper components (`MapEmptySpaceHandler`, `MapZoomTracker`, `POICircleMarker`, `MapCenterController`, `MapComparisonFitEffect`, `MapSelectionSync`, `ApartmentViewForm`, `ApartmentEditorForm`, `LoadingBanner`, `ErrorBanner`, `SortHeader`) are already individually defined — extraction is primarily a file move with export addition.

_Alternatives:_

- One component per file strictly: Would create too many tiny files for single-use helpers. Acceptable boundary is a public export or a component >30 lines.
- Don't touch AddApartmentSheet's internal forms: The existing `ApartmentViewForm` (149→355) and `ApartmentEditorForm` (355→851) are already well-separated internal components. Extracting to files is low-risk.

### Decision 3: App.tsx useState consolidation

**Chosen: Group semantically related state into useReducer where it simplifies the handler surface.** Not all 13 useStates benefit from grouping.

Candidate groups:

- `selectedId`, `compareSelectedIds`, `compareOpen` → `selectionState` reducer (apartment selection + compare)
- `apartmentSheetOpen`, `apartmentSheetMode`, `apartmentSheetTarget` → `sheetState` reducer (add/edit/view sheet)
- `pinsVisible`, `mapExpanded`, `mapZoom` → keep as useState (unrelated, different sources)

_Alternatives:_

- useReducer for everything: Over-engineering. Three independent sliders don't benefit from a reducer.
- Keep all 13 useState: Status quo, but 13 useState triggers the react-doctor warning.

### Decision 4: ScoringConfigPanel deprecation warnings

**Chosen: Minimal targeted fixes — `useRef` for `loading` state, `useReducer` for `config` updates.**

`ScoringConfigPanel` is 353 lines but already well-structured with independent `<hr />`-separated sections. Breaking it further adds indirection without clarity. Focus is on the two react-doctor diagnostics:

- `rerender-state-only-in-handlers`: `loading` is set but never read in JSX → switch to `useRef`
- `no-cascading-set-state`: `config` + `applying` set together → `useReducer` for the config lifecycle

_Alternatives:_

- Break into sub-components per section: Over-engineering for a form that's naturally flat and already uses `<hr />` dividers.

## Risks / Trade-offs

- **[Risk] Import path changes break tests** → Mitigation: Tests reference components by import, not path. Only imports in test files may need updating. Run full test suite after each file extraction.
- **[Risk] Circular dependency via shared utilities** → Mitigation: Utilities are pure functions with no component imports. No risk of circularity.
- **[Risk] Extracted components lose context from parent file** → Mitigation: Props are passed explicitly. No context or closure dependencies exist in the extracted components.
- **[Risk] App.tsx useReducer increases boilerplate** → Mitigation: Only group semantically related state (2 groups of 3 states each). The remaining 7 useState stay as-is.
