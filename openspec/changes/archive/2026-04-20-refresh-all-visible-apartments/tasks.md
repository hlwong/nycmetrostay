## 1. Frontend-v2: Add "Refresh all visible" button and handler

- [x] 1.1 Add `handleRefreshVisible()` function in App.tsx that calls handleRefresh with sortedAndFilteredApartments IDs (uses configured refreshDomains)
- [x] 1.2 Add "Refresh all visible" button in the controls panel's "Selection" group, below the "Select visible" button
- [x] 1.3 Wire flash message to show count of refreshed apartments (e.g., "Refresh requested for N apartments.")

## 2. Verification: Build and test all changes

- [x] 2.1 Run `tsc --noEmit` in frontend-v2 directory — verify no type errors
- [x] 2.2 Run `npm test -- --run` in frontend-v2 directory — verify existing tests still pass
- [ ] 2.3 Manual check: open dev server, apply filters, click "Refresh all visible", verify only filtered apartments are refreshed
