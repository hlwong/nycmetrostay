## Why

`frontend-v2/src/api.ts` (212 lines) is the app's offline resilience layer — the only protection when the backend API is unreachable. It manages the fallback chain: localStorage persistence, JSON.parse error handling, demo data fallback, and timestamp updates on refresh failure. Zero tests means any regression in this layer goes undetected.

## What Changes

- Add `frontend-v2/src/api.test.ts` with ~15 tests covering all api.ts functions
- Tests use Vitest's `vi.spyOn` for fetch mocking and jsdom's localStorage
- Tests cover: fallback loading, API fetch/success/failure paths, localStorage persistence, refresh timestamp updates, preferences merge behavior
- No new dependencies — uses existing Vitest + jsdom setup

## Capabilities

### New Capabilities
- `frontend-v2-api-layer`: Test requirements for apartment loading, saving, refreshing, preferences loading, saving, and fallback persistence behavior

### Modified Capabilities

<!-- None — no existing specs to modify -->

## Impact

- New file: `frontend-v2/src/api.test.ts`
- No changes to production code
- Test runner: `npm test` (Vitest)
