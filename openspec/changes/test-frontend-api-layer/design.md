## Context

`frontend-v2/src/api.ts` (212 lines) is the frontend-v2's data layer. It provides six exported functions for loading/saving apartments and preferences, with a built-in fallback chain: API → localStorage → demo data. The only existing frontend-v2 test (`App.test.tsx`) tests the full App component but doesn't directly test these functions.

The app is personal-use — no CI/CD, no production deployment. Tests should be high-signal, low-maintenance. Vitest with jsdom is already configured and provides localStorage mocking out of the box.

## Goals / Non-Goals

**Goals:**
- Test all six exported functions: `loadApartments`, `saveApartment`, `refreshApartments`, `loadPreferences`, `savePreferences`, plus the fallback helpers
- Cover success and failure paths for each function
- Cover localStorage persistence behavior
- Cover the refresh timestamp update logic (domain-specific timestamp updates)
- ~15-20 tests, using Vitest's `vi.spyOn` for fetch mocking

**Non-Goals:**
- UI rendering tests (already covered by `App.test.tsx`)
- `defaultPreferences` constant tests (trivial, just object equality)
- Integration tests against a real backend

## Decisions

### Decision 1: vi.spyOn(global, 'fetch') for HTTP mocking
Use Vitest's `vi.spyOn` to mock `fetch` globally within each test.

**Rationale:** Simple, effective, no external libraries needed. Each test can set up its own mock response. jsdom provides a real `window` and `localStorage`, so we can test persistence directly.

### Decision 2: jsdom localStorage is sufficient
Use jsdom's built-in localStorage (provided by Vitest's `environment: 'jsdom'`) rather than mocking it.

**Rationale:** jsdom gives us a functional localStorage that behaves like the browser. We can read/write directly to verify persistence. No need to mock — saves test complexity.

### Decision 3: Test each function in isolation
Each test focuses on one function's behavior, not end-to-end flows.

**Rationale:** Isolated tests are easier to reason about and maintain. The App.test.tsx already covers integration flows. We're testing the building blocks.

### Decision 4: Range assertions for timestamps
Test that timestamps are "recent" (within a few seconds of test start) rather than exact equality.

**Rationale:** `new Date().toISOString()` varies slightly between test runs. A tight range (e.g., within 2 seconds) is robust.

### Decision 5: Group tests by function
Each exported function gets its own `describe` block with success/failure sub-scenarios.

**Rationale:** Mirrors the file structure. Makes it easy to find and update tests when api.ts changes.

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| jsdom localStorage may differ from real browser | Acceptable for personal use — jsdom is close enough for our purposes |
| `vi.spyOn` affects global fetch across tests | Reset mocks with `vi.restoreAllMocks()` in `afterEach` |
| Refresh timestamp logic is subtle (domain-specific updates) | Dedicated test cases for each domain combination |
| Deep clone verification is hard to test directly | Verify by modifying returned data and checking localStorage is unchanged |
