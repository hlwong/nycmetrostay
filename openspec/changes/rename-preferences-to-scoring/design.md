## Context

The `/api/preferences` endpoint stores the scoring engine's configuration: budget range, bedroom count, importance weights for building features, commute destination, and POI radius. The `scoring.Apply()` function reads this configuration to compute `SearchFitScore` and `ApartmentSpecFit` for every apartment. When preferences change via PUT, the backend re-scores all apartments.

During exploration of the `wire-preferences-sync` change, we discovered the name "preferences" caused confusion — it was conflated with UI filter state (workspace filters in localStorage) and browser preferences. Renaming to "scoring" disambiguates: this endpoint configures the scoring engine, not transient UI state.

## Goals / Non-Goals

**Goals:**
- Rename endpoint `GET/PUT /api/preferences` → `GET/PUT /api/scoring`
- Rename Go model `Preferences` → `Scoring` and all related symbols
- Rename TypeScript type `Preferences` → `Scoring` and all client functions
- Update `frontend-api-layer` spec to reflect new names
- Zero behavioral changes — same request/response shapes, same scoring logic

**Non-Goals:**
- Change the endpoint behavior (still GET returns scoring config, PUT saves + re-scores)
- Rename the `apartment-search-preferences` capability (describes the domain concept, not the endpoint)
- Add or remove fields from the scoring configuration
- Change localStorage key names (workspace filters are separate from scoring)

## Decisions

### 1. Top-level resource name: `scoring` over `criteria` or `search-config`
**Decision:** Use `/api/scoring`.
**Rationale:** `scoring` directly communicates what the endpoint does — it configures the scoring engine. The function it feeds is called `scoring.Apply()`. `criteria` is accurate but less connected to the codebase. `search-config` is verbose and introduces a new compound term.
**Alternatives considered:** `criteria` (also valid, but `scoring` has stronger codebase affinity), `search-preferences` (keeps the ambiguous "preferences" word).

### 2. Rename scope: mechanical, no behavioral changes
**Decision:** Perform a pure find-and-replace rename across all files. No logic changes, no field reordering, no type restructuring.
**Rationale:** The rename is purely about clarity. Mixing it with behavioral changes creates risk and makes review harder. The old and new names refer to the exact same concept — only the label changes.
**Alternatives considered:** Rename + restructure the type (would conflate two concerns, harder to review).

### 3. Spec update: MODIFIED requirements for endpoint/function name changes
**Decision:** Use `## MODIFIED Requirements` in the `frontend-api-layer` delta spec to update requirement text that references `/api/preferences`, `loadPreferences`, `savePreferences`, etc.
**Rationale:** The spec's requirements describe behavior. When function names and endpoint paths change, the requirement text must match reality. Using MODIFIED preserves the full requirement context at archive time.
**Alternatives considered:** Skip spec update (specs would be stale), use RENAMED (RENAMED is for requirement name changes, not content changes).

## Risks / Trade-offs

| Risk | Impact | Mitigation |
|------|--------|------------|
| Missed reference in test file | Test fails with undefined symbol | Go compiler catches all type/function name mismatches; TypeScript `tsc --noEmit` catches frontend |
| Vite proxy config references old path | Frontend dev server fails to proxy | Vite proxy uses wildcard `/api` → `localhost:8000`, no per-endpoint config |
| Downstream consumers of old endpoint | Broken integration | No known consumers — endpoint is not used in production |

## Migration Plan

1. Rename Go model and all references (backend compiles clean)
2. Rename TypeScript types and client functions (frontend compiles clean)
3. Update `frontend-api-layer` spec
4. Run full test suite to verify zero regressions
5. No database migration needed — SQLite stores JSON by field tags, which are unchanged
6. Rollback: revert the rename commit
