## 1. Create telemetry tracker hook

- [ ] 1.1 Create `frontend-v2/src/hooks/useTelemetryTracker.ts` exporting `useTelemetryTracker(faro)` returning `{ track }` where `track: (eventName: string, context: string, extra?: Record<string, string>) => void`
- [ ] 1.2 `track` uses `useCallback` for stability, defaults `flow_name` to `"workspace_interaction"` and `outcome` to `"success"`, generates `request_id` via `generateRequestId()`

## 2. Integrate hook into App.tsx

- [ ] 2.1 Import and invoke `useTelemetryTracker(faro)` in `App` component
- [ ] 2.2 Replace `pushFlowEvent(...)` calls in `handleCompareSelectedIdsChange` and `handleCompareOpenChange` with `track(...)`
- [ ] 2.3 Verify `handleSaveApartment` has no `pushFlowEvent` calls (no changes needed; it uses toast, not telemetry)
- [ ] 2.4 Replace inline `faro?.api.pushEvent(...)` calls in map-popup compare add/remove callbacks with `track(...)`

## 3. Inline pass-through handlers

For handlers that currently call `pushFlowEvent`, replace with `track()` when inlining.

- [ ] 3.1 Inline `handleSearchQueryChange` → `onSearchQueryChange` JSX prop
- [ ] 3.2 Inline `handleBedroomsChange` → `onBedroomsChange` JSX prop
- [ ] 3.3 Inline `handlePriceRangeChange` → `onPriceRangeChange` JSX prop
- [ ] 3.4 Inline `handleSortChange` → `onSortChange` JSX prop
- [ ] 3.5 Inline `handleAmenityToggle` → `onAmenityToggle` JSX prop
- [ ] 3.6 Inline `handleTransitToggle` → `onTransitToggle` JSX prop
- [ ] 3.7 Inline `handleExclusionToggle` → `onExclusionToggle` JSX prop
- [ ] 3.8 Inline `handleSelectApartment` → `onSelectApartment` JSX prop
- [ ] 3.9 Inline `handleSaveFilters` → `onSaveFilters` JSX prop
- [ ] 3.10 Inline `handleRecenter` — simple toast + inline
- [ ] 3.11 Inline `handleTogglePins` — simple setState + toast + inline

## 4. Clean up

- [ ] 4.1 Remove `pushFlowEvent` function from `App.tsx`
- [ ] 4.2 Remove dead handler function declarations
- [ ] 4.3 Remove dead imports: `generateRequestId` (from `@/api/request-id`), `pushFlowEvent` function, and `useFaro` if unused after hook adoption

## 5. Verification

- [ ] 5.1 `npm run build` — clean compilation
- [ ] 5.2 Visual check: telemetry events unchanged (same names, same payloads)
- [ ] 5.3 `npx tsc --noEmit` — no type errors
