# Design: Fix Backend Spec Gaps

## Context

The backend has several spec-compliance gaps found during an exhaustive
comparison. The gaps span three areas:

1. **Input validation** — review ratings accepted without bounds checking
2. **Data freshness** — derived scores stored but not recomputed on read
3. **Feature completeness** — missing POI classification, inconsistent
   domain defaults, deprecated API usage

The backend uses a single SQLite database, Go 1.26+, and serves a
SvelteKit frontend-v2. Scoring is deterministic (same inputs always produce
same scores), which means recomputing on read is safe and cheap.

## Goals / Non-Goals

**Goals:**

- Close all medium-severity spec gaps (review validation, stale scoring)
- Close low-severity gaps (parks, batch domains, error messages,
  deprecated API)
- Add spec delta files documenting the changes
- Maintain backward compatibility — no breaking API changes

**Non-Goals:**

- Frontend-v2 changes (those are tracked separately)
- Major refactoring of scoring or data layer
- Adding new scoring dimensions
- Changing the confidence model

## Decisions

### D1: Recompute scoring on every read

Rather than adding a "dirty flag" or invalidation trigger, recompute
`scoring.Apply()` in `handleListApartments` and `handleGetApartment`.
The scoring is pure (deterministic from stored payloads + preferences),
so recomputing is safe and avoids the complexity of tracking staleness.

**Alternatives considered:**

- Only recompute when ratings change — but other fields could change via
  direct DB access
- Add a `computed_at` timestamp — adds complexity without clear benefit
- Recompute only `reviewAdjustment` — partial recompute is fragile; full
  recompute is simpler

### D2: Review validation returns 400 with descriptive error

Out-of-bounds ratings return HTTP 400 with a field-level error message
(e.g., `"layoutSpaceRating must be between 1 and 5"`). The apartment is
not partially saved — the entire review update is rejected.

### D3: Batch refresh empty domains defaults to ALL (matching single-refresh)

Aligns user expectations: sending no domains means "refresh everything."
Currently single-refresh does this in `clients.Refresh()` but
batch-refresh bypasses the default because it passes the slice directly.

### D4: Park classification as context-only

Add `leisure == "park"` → `"park"` to `classifyPOI()`. Parks are
displayed in POI context but don't drive scoring (consistent with
bodegas, restaurants, etc.).

### D5: Batch refresh error messages list failed domains

Instead of a generic "some external lookups failed," track which domains
returned errors during refresh and include them in the per-item error
message.

**Alternatives considered:**

- Return a structured error array — adds frontend-v2 parsing complexity, a
  string message is simpler
- Use a new field on `RefreshResultItem` — adds API surface, a
  descriptive `Error` string is sufficient

## Risks / Trade-offs

- **Recompute on read adds latency** — scoring is pure Go math with no
  I/O, so the cost is negligible (sub-millisecond per apartment). For
  large lists, this is still fast enough.
- **Rejecting partial review updates** — if one rating is out of bounds,
  the whole update fails. This is stricter but prevents inconsistent
  state. The error message tells the user exactly what to fix.
