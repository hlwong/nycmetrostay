## 1. Backend: Update confidence() to track Provider fields

- [x] 1.1 Add a `usedFallback` helper function that checks if any of commute, subway, or POI results used non-route-based providers (empty Provider = haversine fallback)
- [x] 1.2 Modify `confidence()` in `scoring.go`: return High only when all major inputs have route-based Providers AND are non-zero; return Medium when data exists but any uses fallback; keep Low for missing data
- [x] 1.3 Add unit test: "route-based provider yields high confidence" — verify Provider = "google_directions"/"route-based" → High
- [x] 1.4 Add unit test: "haversine fallback yields medium confidence" — verify empty/missing Provider with non-zero data → Medium (not High)

## 2. Frontend-v2: Add commute scenario row to workbench

- [x] 2.1 Add "commuteScenario" entry to `defaultVisibleRows` array in `frontend-v2/src/data.ts`
- [x] 2.2 Add "Commute scenario" label mapping in the `labelMap` of `renderCell()` in `App.tsx`
- [x] 2.3 Implement commute scenario render case: display destination address + arrive-by time (format as "HH:MM AM/PM") from preferences, or "Not configured" if no commute data exists
- [x] 2.4 Wire the commute scenario row to pull destination/time from `preferences` prop passed via props chain

## 3. Frontend-v2: Distinguish scoring-critical vs context-only POI categories

- [x] 3.1 Define a `scoringCategories` set in `App.tsx`: `new Set(["grocery", "pharmacy"])`
- [x] 3.2 In the collapsed POI context section (`<details>` rendering), apply conditional CSS class: scoring categories use default styling, others get `.context-only` class
- [x] 3.3 Add `.context-only` CSS rule in `App.css`: muted text color (e.g., `color: #888`) or small "context" label badge

## 4. Frontend-v2: Display current arrive-by values in preferences panel

- [x] 4.1 In `PreferencesPanel`, add a formatted display above the hour/minute inputs showing current time (e.g., `Arrive ${draft.commuteArriveByHour}:${String(draft.commuteArriveByMinute).padStart(2, '0')} AM/PM`)
- [x] 4.2 Use existing `formatTimestamp` or create a simple `formatTime(hour, minute)` helper for the display

## 5. Verification: Build and test all changes

- [x] 5.1 Run `go build ./...` and `go test ./...` in backend — verify confidence tests pass
- [x] 5.2 Run `tsc --noEmit` in frontend-v2 — verify no type errors from new row/render logic
- [x] 5.3 Run `npm test -- --run` in frontend-v2 — verify all existing tests still pass
- [ ] 5.4 Manual check: open dev server, add apartment, trigger commute refresh, verify confidence reflects Provider field correctly
