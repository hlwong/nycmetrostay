## Context

Currently, POST /api/apartments/{id}/refresh synchronously calls external APIs (Overpass POIs, Google Directions, geocoding) and blocks the HTTP handler until all complete — up to 47 seconds observed. The frontend awaits this response before updating the UI, creating a "nothing is happening" experience.

## Goals / Non-Goals

**Goals:**

- Refresh endpoint returns immediately (202 Accepted), not after all work completes
- Frontend knows when refresh is done so it can reload data
- Existing refresh logic (domain order, error handling, timestamp updates) unchanged
- Single apartment refresh + batch refresh both async
- Minimal schema change — add one lightweight column

**Non-Goals:**

- WebSocket / SSE push notifications (adds infra complexity; polling is sufficient for this scale)
- Progress indicators (e.g., "2 of 4 domains complete") — just pending/complete
- Canceling in-flight refreshes
- Changing which external APIs are called during refresh

## Decisions

### Decision 1: Polling over SSE/WebSocket

**Chosen: Polling.** Frontend polls GET /api/apartments/{id} every 2s checking `refresh_status`.

_Alternatives:_

- SSE: Requires persistent connection, Go handler architecture changes, connection management. Overkill for a single boolean per apartment.
- WebSocket: Same complexity, plus Go standard library has no built-in WebSocket support (would need gorilla/websocket).
- Long-polling: Simpler than SSE but still ties up a goroutine; no advantage over simple polling at this scale (< 10 apartments).

### Decision 2: Status column over timestamp comparison

**Chosen: `refresh_status TEXT NOT NULL DEFAULT 'idle'` on apartments table.**

_Alternatives:_

- Comparing timestamps: `apartment.RefreshedAt > lastKnownRefreshedAt`. Fragile — requires frontend to track "last known" timestamps per apartment, and refreshes that complete without changing any data wouldn't update the timestamp.
- Separate refresh_jobs table: Overkill — only one refresh per apartment at a time makes sense.

### Decision 3: Background goroutine per refresh

**Chosen: Single goroutine spawned per refresh request, writes results to SQLite directly.**

Rationale: Keeps the existing `s.refreshApartment()` function unchanged. The handler validates the apartment exists, sets status to `pending`, spawns a goroutine that calls the same refresh logic, then sets status to `completed` or `failed`.

### Decision 4: Frontend polling strategy

**Chosen: Poll GET /api/apartments/{id} every 2s for up to 60s.**

The frontend fires refresh (expecting 202), immediately shows "Refreshing…" state, then polls. On `completed`, triggers `workspace.actions.refresh()` to reload the full list. On `failed`, shows error toast. On timeout, shows warning that refresh may still be in progress.

## Risks / Trade-offs

- **Race condition on concurrent refreshes**: If user triggers refresh twice quickly, two goroutines could write conflicting results.
  → Mitigation: Handler checks `refresh_status` — if already `pending`, return 409 Conflict.

- **Goroutine leak on server shutdown**: If the server shuts down mid-refresh, the goroutine is orphaned and SQLite write may fail.
  → Mitigation: Pass context with timeout; goroutine exits gracefully if context is cancelled. Docker restart handles cleanup.

- **Polling adds network load**: 2s polling for 60s = 30 requests per refresh.
  → Mitigation: Only poll while status is `pending`; stop on completion/failure. At < 5 apartments, this is negligible.

- **Database write from background goroutine**: SQLite in WAL mode handles concurrent reads safely. The background goroutine writes to the same connection/transaction that the handler used.
  → Mitigation: Use the existing store methods which handle their own transactions. WAL mode already configured.

- **`refresh_status` becomes stale if goroutine crashes**: If the goroutine panics without updating status, apartment is stuck in `pending`.
  → Mitigation: Add a deferred recover in the goroutine that sets status to `failed` on panic. Frontend timeout (60s) also handles this.
