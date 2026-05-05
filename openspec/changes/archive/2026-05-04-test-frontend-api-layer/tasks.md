## 1. Test scaffolding

- [x] 1.1 Create `frontend-v2/src/api.test.ts` with Vitest imports and setup
- [x] 1.2 Implement `mockFetch(response, status)` helper for common fetch mocking
- [x] 1.3 Implement `clearLocalStorage()` helper for test isolation
- [x] 1.4 Implement `recentTimestamp()` helper for timestamp range assertions

## 2. loadFallbackApartments tests

- [x] 2.1 Test no localStorage → returns deep clone of demo apartments
- [x] 2.2 Test valid localStorage data → returns parsed apartments
- [x] 2.3 Test invalid JSON in localStorage → falls back to demo apartments
- [x] 2.4 Test returned data is a deep clone (modifying it doesn't affect localStorage)

## 3. persistFallbackApartments tests

- [x] 3.1 Test successful persistence to localStorage
- [x] 3.2 Test data round-trips through localStorage

## 4. loadApartments tests

- [x] 4.1 Test API success → returns source 'api' and persists data
- [x] 4.2 Test API 404 response → returns source 'demo' with fallback
- [x] 4.3 Test network error → returns source 'demo' with fallback

## 5. saveApartment tests

- [x] 5.1 Test new apartment (isNew=true) API success → returns source 'api'
- [x] 5.2 Test new apartment API failure → adds to fallback, returns source 'demo'
- [x] 5.3 Test existing apartment (isNew=false) API success → returns source 'api'
- [x] 5.4 Test existing apartment API failure → replaces in fallback, returns source 'demo'

## 6. refreshApartments tests

- [x] 6.1 Test single apartment refresh success → returns source 'api'
- [x] 6.2 Test batch apartment refresh success → returns source 'api'
- [x] 6.3 Test single apartment refresh failure → updates only specified domain timestamps
- [x] 6.4 Test batch apartment refresh failure → updates timestamps for all specified IDs
- [x] 6.5 Test refresh failure leaves non-targeted apartments unchanged
- [x] 6.6 Test refresh failure leaves non-targeted timestamps unchanged

## 7. loadFallbackPreferences tests

- [x] 7.1 Test no localStorage → returns deep clone of defaultPreferences
- [x] 7.2 Test valid localStorage → merges saved data with defaults
- [x] 7.3 Test partial saved preferences → only overridden fields change
- [x] 7.4 Test invalid JSON → falls back to defaultPreferences

## 8. persistFallbackPreferences tests

- [x] 8.1 Test successful persistence to localStorage
- [x] 8.2 Test data round-trips through localStorage

## 9. loadPreferences tests

- [x] 9.1 Test API success → returns source 'api' and persists data
- [x] 9.2 Test API failure → returns source 'demo' with fallback

## 10. savePreferences tests

- [x] 10.1 Test API success → returns source 'api'
- [x] 10.2 Test API failure → persists to localStorage, returns source 'demo'

## 11. Verification

- [x] 11.1 Run `npm test` and verify all tests pass
- [x] 11.2 Run `npm test` to verify no regressions in App.test.tsx
