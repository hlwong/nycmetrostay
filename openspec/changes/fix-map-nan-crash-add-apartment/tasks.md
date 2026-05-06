## 1. Map viewport coordinate filter

- [x] 1.1 Add `.filter()` in MapViewport.tsx to exclude apartments with undefined, null, zero, or non-finite latitude/longitude before rendering `<MapMarker>` pins
- [x] 1.2 Verify the existing mock apartment data (both records have valid coordinates) renders pins correctly after filter is added

## 2. Test validation — frontend

- [ ] 2.1 Run `npx vitest run` in frontend-v2 and confirm all tests pass (unit + interaction)
- [ ] 2.2 Repeat test run ×3 total to validate stability under repeated execution
- [ ] 2.3 Remove the temporary debug test files (`src/debug-buttons.test.tsx`)

## 3. Test validation — backend

- [x] 3.1 Set `RENTCAST_ENRICHMENT_ENABLED=false` and verify no RentCast API calls are made during tests
- [x] 3.2 Run Go tests + vet in backend and confirm all pass
- [x] 3.3 Repeat backend test run ×3 total

## 4. QA validation (Chrome DevTools MCP)

- [x] 4.1 Open the app in browser, click "Add apartment", enter address, save — verify no crash occurs
- [x] 4.2 Verify new apartment row appears in DataTable but no map pin renders for it
- [x] 4.3 Select the newly added apartment via table checkbox — verify compare functionality works
- [x] 4.4 Repeat interaction flow 3 times to confirm stability
