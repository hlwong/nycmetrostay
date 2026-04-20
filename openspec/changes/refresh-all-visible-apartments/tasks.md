## 1. Frontend: Add "Refresh all visible" button and handler

- [ ] 1.1 Add `handleRefreshVisible()` function in App.tsx that calls handleRefresh with sortedAndFilteredApartments IDs (uses configured refreshDomains)
- [ ] 1.2 Add "Refresh all visible" button in the controls panel's "Selection" group, below the "Select visible" button
- [ ] 1.3 Wire flash message to show count of refreshed apartments (e.g., "Refresh requested for N apartments.")

## 2. Verification: Build and test all changes

- [ ] 2.1 Run `tsc --noEmit` in frontend directory — verify no type errors
- [ ] 2.2 Run `npm test -- --run` in frontend directory — verify existing tests still pass
- [ ] 2.3 Manual check: open dev server, apply filters, click "Refresh all visible", verify only filtered apartments are refreshed
