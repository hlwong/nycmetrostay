## Context

Phase 1 (`add-faro-frontend-observability`, archived 2026-05-12) installed Grafana Faro Web SDK v2.6.3 in the frontend-v2 as an additive observability path. Faro captures browser-native signals (Web Vitals, uncaught errors, console breadcrumbs, session metadata, navigation timing) and routes them through Alloy's `faro.receiver` → Loki.

Phase 1 explicitly left the existing flow-level telemetry path untouched: `POST /api/telemetry` with ~12 `sendTelemetry()` calls across `App.tsx`, `ErrorBoundary.tsx`, and `useWorkspaceFilters.ts`. These two paths are **completely disconnected** — a Faro error event in Loki has no way to be correlated with the API call that triggered it, and a `sendTelemetry` event in Loki carries no browser session context.

The Phase 1 design document pre-specified the Phase 2 direction under "Decision 8: Correlation ID Ownership." This change implements that decision.

**Current X-Request-Id flow:**

```
Frontend                            Backend
┌──────────────┐                    ┌─────────────────────┐
│ API Client   │──fetch()──────────▶│ withLogging MW      │
│ (no header)  │                    │  generateRequestID()│
│              │◀──X-Request-Id────│  returns in header   │
└──────────────┘                    └─────────────────────┘
```

The frontend ignores the response header and never passes an ID on requests. The backend always generates a fresh UUID per request regardless.

**Current telemetry split:**

| Path          | What It Captures                                  | Transport                          | Destination                      |
| ------------- | ------------------------------------------------- | ---------------------------------- | -------------------------------- |
| Faro SDK      | Web Vitals, errors, console, sessions, nav timing | `POST /collect` (Alloy)            | Loki                             |
| sendTelemetry | Flow events (load, save, refresh, error boundary) | `POST /api/telemetry` (Go backend) | Backend logs → (eventually) Loki |

These two paths never share an ID. An error boundary telemetry event can't be correlated with the Faro error that preceded it.

## Goals / Non-Goals

**Goals:**

- Frontend generates a correlation ID per logical operation and flows it through every layer
- Faro `pushEvent` replaces `sendTelemetry` for flow-level telemetry, consolidating observability into one path
- Correlation ID links API requests, Faro events, and Faro's auto-generated session ID — making every signal traceable
- Backend accepts frontend-generated `X-Request-Id` with no behavioral change (already returns the header)
- `initFaro()` exposes the Faro instance for `pushEvent` use
- Existing tests pass with updated telemetry expectations

**Non-Goals:**

- Backend-side distributed tracing (no Tempo in stack)
- Removing the `/api/telemetry` endpoint (deprecated but kept for backward compat)
- Changing Faro's session management (Faro's internal `session_id` is additive, not replaced)
- Cross-service correlation (single-backend architecture; no downstream service calls)
- `@grafana/faro-web-tracing` (requires Tempo/OTLP trace backend — not in stack)
- Changing Alloy or Loki configuration (Phase 1 transport remains unchanged)

## Decisions

### Decision 1: Frontend owns correlation ID generation

**Choice:** Frontend generates `crypto.randomUUID()` per logical operation in `fetchJSON`. Backend reads `X-Request-Id` from request header first, falls back to `generateRequestID()` if absent.

**Rationale:** The Phase 1 design already made this call — it's the only way to get the correlation ID into Faro events BEFORE the API response arrives. When `pushEvent` is called during an operation (e.g., "refresh started"), the backend hasn't responded yet, so the frontend can't know the backend's ID. Flipping ownership to the frontend solves the timing problem cleanly.

`crypto.randomUUID()` is available in all modern browsers (Chrome 92+, Firefox 95+, Safari 15.4+, Edge 92+) and generates RFC 9562 UUIDv4 with no dependencies.

**Alternatives considered:**

- W3C `traceparent` header via `@grafana/faro-web-tracing` — requires the tracing package + Tempo backend; overkill for single-backend flow-level correlation
- Continue backend-generated IDs — doesn't work when telemetry is emitted before the API response arrives
- UUID library — unnecessary dependency; `crypto.randomUUID()` is built into the browser

### Decision 2: Correlation ID generated in fetchJSON, not per-call-site

**Choice:** `fetchJSON` generates the UUID at the start of each call, stores it, and attaches it as `X-Request-Id` request header. Callers don't manage IDs.

**Rationale:** Every `fetchJSON` call maps to a logical operation (load apartments, save apartment, refresh, etc.). Generating in the base helper ensures zero gaps — no call site can forget the header. The correlation ID is available within `fetchJSON`'s scope for telemetry calls if needed, though most telemetry is emitted by the caller, not by the client.

**Risk:** Non-`fetchJSON` API calls (e.g., `refreshApartment` uses raw `fetch()` not `fetchJSON`) would miss the header. → Mitigation: Audit all raw `fetch()` calls and add explicit `X-Request-Id` generation.

### Decision 3: initFaro() returns the Faro instance

**Choice:** `initFaro()` returns `ReturnType<typeof initializeFaro> | undefined` (the Faro instance, or `undefined` when gated). Callers check for existence before calling `faro.api.pushEvent(...)`.

**Rationale:** Currently `initFaro()` returns `void`. The Faro instance is needed for `pushEvent()`. Returning it directly (rather than storing in a module-level variable) makes the dependency explicit and testable — callers receive the instance and mock it in tests.

**Alternative:** Module-level `export const faro = ...` — simpler but harder to mock in tests and creates implicit global state.

### Decision 4: pushEvent schema for flow telemetry

**Choice:** `pushEvent` calls use a consistent schema:

```typescript
faro.api.pushEvent("flow_event", {
    event_name: "apartment_load_failed",
    flow_name: "apartment_load",
    outcome: "fallback",
    request_id: correlationId, // Matches X-Request-Id header
    ...rest,
})
```

**Rationale:** Matches the existing `sendTelemetry` payload shape so the semantics don't change — only the transport does. The `request_id` field is new and maps to the `X-Request-Id` header. Faro's `session_id` is automatically attached by the SDK, linking flow events to browser session context.

### Decision 5: Correlation ID threading in async operations

**Choice:** For operations that span multiple `fetchJSON` calls (e.g., load apartments → load scoring), each call gets its own correlation ID. The caller is responsible for passing a `requestId` to `pushEvent` if it wants to associate a telemetry event with a specific request.

**Rationale:** Most flow telemetry events are tied to a single API call (save succeeded, load failed). The rare multi-request flows (polling, batch refresh) get separate IDs per request — this is simpler than building an explicit span/root-span model and matches the existing granularity of `sendTelemetry` calls.

### Decision 6: UI-only events generate their own correlation IDs

**Choice:** Telemetry events for pure UI interactions with no associated API call (viewport_search, apartment_focus_changed, compare_set_changed, compare_mode_entered/exited, compare_set_removed — all 9 App.tsx call sites) SHALL generate a fresh correlation ID via `generateRequestId()` at the call site and pass it to `pushEvent`.

**Rationale:** These events are triggered by user actions (typing, clicking, toggling) with no `fetchJSON` call. Per Decision 2, correlation IDs are generated in `fetchJSON` — but these sites never call `fetchJSON`. Generating a fresh ID at the call site keeps the pattern consistent (every event has a `request_id`) without over-engineering a shared context.

**Note on `pushEvent` attribute types:** Faro's `EventAttributes = Record<string, string>` — all attribute values MUST be strings. Existing `sendTelemetry` call sites already use string values (`outcome: "success"`, `context: "search: ..."`), so this is compatible. Any future numeric or boolean attributes must be stringified.

### Decision 7: /api/telemetry deprecation strategy

**Choice:** Keep the endpoint functional. Mark it as deprecated with a comment. `sendTelemetry()` becomes a no-op wrapper with a console warning in development. Remove after one release cycle if no issues.

**Rationale:** The backend handles `POST /api/telemetry` via `handleTelemetry` — it's a simple request-id-bearing logger. Keeping it costs nothing. Removing it immediately risks undetected callers (though audit shows all callers are in-repo). Conservative approach: deprecate, observe, remove.

### Decision 8: Backend X-Request-Id middleware change

**Choice:** In `withLogging`, change the UUID generation from unconditional to conditional:

```go
requestID := strings.TrimSpace(r.Header.Get("X-Request-Id"))
if requestID == "" {
    requestID = generateRequestID()
}
```

This is **already the current code** — no change needed. The backend already reads the header first and falls back. The only gap was that the frontend never sent the header. Closing the loop requires only frontend changes.

**Verified:** `server.go` line 76-79 already implements this logic. Backend tests at line 60-61 and 73-84 already verify `X-Request-Id` preservation.

## Risks / Trade-offs

- **Correlation ID cardinality in Loki**: Every API call generates a new UUID. Without proper LogQL queries, this could produce noisy dashboards. → Mitigation: This is the same cardinality as existing `X-Request-Id` generation in the backend — no net increase. Loki handles high-cardinality labels via structured log fields (not indexed labels).

- **Multiple correlation IDs per user action**: A "load workspace" action triggers N API calls → N correlation IDs. This is coarser than a single trace ID. → Mitigation: Faro's `session_id` groups all events within a browser session. Correlation ID links individual API calls. Together they provide both session-wide and per-request scope. Adding a "root operation ID" would be a Phase 3 enhancement if needed.

- **pushEvent vs. sendTelemetry behavior**: `pushEvent` is fire-and-forget through Faro's internal transport queue. If Alloy is down, events are silently dropped (consistent with existing silent degradation). `sendTelemetry` was also fire-and-forget, so no regression.

- **Test mock complexity**: `initFaro()` returning an instance means tests need to mock Faro's API. → Mitigation: Existing tests already mock `sendTelemetry` with `vi.fn()`. Mocking `pushEvent` on a mock Faro instance is the same pattern — a one-line mock change.

- **raw fetch() calls without X-Request-Id**: `refreshApartment` and `refreshBatch` in `client.ts` use raw `fetch()` (they need access to response status for 409 handling). → Mitigation: Extract a shared `fetchWithRequestId` helper that both `fetchJSON` and the raw `fetch` calls use. Single source of truth for UUID generation + header attachment.

## Migration Plan

1. **Create shared `fetchWithRequestId` helper** — generates UUID, attaches header, used by both `fetchJSON` and raw `fetch` calls
2. **Update `initFaro()` to return instance** — `ReturnType<typeof initializeFaro> | undefined`
3. **Migrate telemetry call sites one at a time** — replace `sendTelemetry(...)` with `faro?.api.pushEvent(...)`
4. **Verify all tests pass** — updated mocks for Faro instance + pushEvent
5. **Deprecate `sendTelemetry`** — mark with `@deprecated` JSDoc + console warning in dev

### Rollback

- Revert: Frontend-only change. Roll back the commit. Backend is unchanged.
- Compatibility: `/api/telemetry` remains functional; old `sendTelemetry` clients (if any external) still work
- No database migration, no config changes, no infra changes

## Open Questions

- Should the correlation ID be included in telemetry events for non-API operations (e.g., UI interactions like "toggled scoring panel")? Currently out of scope — flow telemetry only.
- When (if ever) should `/api/telemetry` be removed? Decision deferred to post-migration observation.
