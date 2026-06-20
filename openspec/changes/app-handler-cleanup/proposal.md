## Why

`App.tsx` defines 15+ handler functions that are 1-3 line wrappers — they call `workspace.actions.set*(...)` or `setState(...)` and optionally `pushFlowEvent(...)`. The telemetry push is the main reason these exist as named functions instead of inline callbacks. Each handler adds 6-8 lines of indirection; the file is ~400 lines where ~150 are pass-through glue.

Extract a `useTelemetryTracker` hook for the repeated `faro?.api.pushEvent("flow_event", ...)` pattern, then inline the pass-through handlers. `App.tsx` becomes a layout file, not a handler hub.

## What Changes

- Create `frontend-v2/src/hooks/useTelemetryTracker.ts` — returns `track(eventName, context)` helper
- Inline 10 pure-pass-through handlers into JSX: `handleSearchQueryChange`, `handleBedroomsChange`, `handlePriceRangeChange`, `handleSortChange`, `handleAmenityToggle`, `handleTransitToggle`, `handleExclusionToggle`, `handleSelectApartment`, `handleSaveFilters`, `handleRecenter`, `handleTogglePins`
- Simplify `handleCompareSelectedIdsChange`, `handleCompareOpenChange`, `handleApartmentSheetOpenChange` to use `track()`
- Replace `pushFlowEvent` helper in `handleSaveApartment` and inline map-popup calls with `track()`
- Remove `pushFlowEvent` function from `App.tsx`
- No behavior change — identical telemetry events, identical UX

## Capabilities

### New Capabilities

- `telemetry-tracker-hook`: reusable `useTelemetryTracker(faro)` hook encapsulating the `faro?.api.pushEvent` pattern

### Modified Capabilities

None — no spec-level requirement changes. Telemetry events are identical; only the caller structure changes.

## Impact

- **hooks/useTelemetryTracker.ts**: new file (~20 lines)
- **App.tsx**: remove ~150 lines of handler wrappers and `pushFlowEvent`
- No API change, no backend change, no test changes
