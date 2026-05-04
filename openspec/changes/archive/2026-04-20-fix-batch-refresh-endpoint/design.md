## Context

The `persist-review-ratings` change (archived) marked task 2.1 as complete: "Remove duplicate route `POST /api/apartments/refresh-batch`". However, the actual code was never updated — both routes remain in `server.go`:

```go
mux.HandleFunc("GET /api/apartments/{id}", srv.handleGetApartment)        // line 37
mux.HandleFunc("PATCH /api/apartments/{id}", srv.handleUpdateApartment)   // line 38
mux.HandleFunc("POST /api/apartments/refresh", srv.handleRefreshBatch)    // line 35 — canonical endpoint
mux.HandleFunc("GET /api/apartments/{id}/refresh", srv.handleRefreshApartment)
mux.HandleFunc("POST /api/apartments/{id}/review", srv.handleReviewApartment)
mux.HandleFunc("PUT /api/preferences", srv.handlePutPreferences)          // line 40
mux.HandleFunc("PATCH /api/apartments/refresh-batch", srv.handleRefreshBatch) // line 39 — DUPLICATE, dead code
```

The frontend-v2 (`frontend-v2/src/api.ts` line 89) calls `/api/apartments/refresh`, never `/refresh-batch`. No other consumer references the duplicate.

## Goals / Non-Goals

**Goals:**
- Remove the dead-code route registration at line 39 of `server.go`
- Verify no code paths (frontend-v2, tests, scripts) reference `/refresh-batch`

**Non-Goals:**
- Changing any API behavior or contract
- Adding new endpoints or modifying existing ones
- Spec-level changes — this is purely implementation cleanup

## Decisions

1. **Remove line 39 only.** Both routes map to the same handler (`handleRefreshBatch`), so removing one has zero behavioral impact. The `/api/apartments/refresh` route stays as the canonical endpoint.

2. **No migration needed.** Since both endpoints had identical behavior, no client needs updating. The frontend-v2 already uses the correct path.

3. **Skip spec artifact.** This change modifies code only — no requirement or behavior changes. The original task was marked complete but never applied to code.

## Risks / Trade-offs

- **[Risk]** External consumers (not tracked in this repo) might rely on `/refresh-batch`.
  **Mitigation:** Low risk — the endpoint has always been dead duplicate code, and no documentation or tests reference it. If an external consumer exists, they'd get a 405 Method Not Allowed now, which is clearer than silently accepting requests to a redundant path.
