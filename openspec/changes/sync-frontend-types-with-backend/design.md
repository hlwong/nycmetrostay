## Context

The frontend-v2 TypeScript types were written to accommodate both demo data (which uses `null` for missing values) and API data (which returns actual float64 values with defaults of 0). This dual-source approach was reasonable in isolation but creates a type contract mismatch: the backend never sends null for numeric fields, so `number | null` misrepresents the API contract.

Similarly, the `ComputedBreakdown` interface was written before all scoring detail fields were added to the backend response. The extra fields flow through as unrecognized JSON properties — TypeScript ignores them silently since it's structurally typed.

## Goals / Non-Goals

**Goals:**
- Align frontend-v2 types with actual backend return values.
- Fix vendor suggestion merge bug caused by `??` not detecting 0 as "missing."
- Fix display formatting for zero-value numeric fields.
- Make scoring detail fields available in TypeScript for future UI features.

**Non-Goals:**
- Change how the backend sends data (it already does the right thing).
- Add new UI features that use scoring detail fields (future work).
- Refactor the drawer component or change save flow logic.

## Decisions

### Decision 1: Use `=== 0` check instead of `??` for vendor suggestion merge
**Current code:** `apartment.rent ?? (suggestion.rent || null)` — fails when rent=0.
**New code:** `apartment.rent === 0 ? suggestion.rent : apartment.rent`

**Rationale:** This mirrors the existing pattern used for feature fields (`apartment.elevator === 'unknown' ? suggestion.elevator`). Zero is semantically "missing" in this domain — no real apartment has $0 rent.

### Decision 2: Treat 0 as "Unknown" in formatting functions
`formatCurrency(0)` → `"Unknown"` (not `"$0"`). Same for `formatCount`.

**Rationale:** Backend uses 0 as a sentinel default meaning "no data yet." Displaying "$0" is misleading to users. The alternative — mapping 0→null at the API layer — adds a transformation step that scatters throughout the codebase. Centralizing it in formatting functions keeps changes minimal and localized.

### Decision 3: Add scoring detail fields as required `number` on ComputedBreakdown
All backend scoring paths populate these fields (defaulting to 0 if not computed). They are always present in the JSON response.

**Rationale:** The backend always returns them — they're set by `scoring.Apply()` which initializes all points to 0 before computing. Making them required prevents accidental undefined access and matches reality.

## Risks / Trade-offs

[Risk] Changing `number | null` → `number` could cause type errors in places that currently pass null for these fields (e.g., draft objects during form editing).
→ [Mitigation]: In the drawer, users enter values via `<input>` which produces numbers or empty strings. Empty string inputs are already handled by the existing onChange handlers (`event.target.value ? Number(...) : null`). The type change means we should update those to `0` instead of `null`, but this is a minor adjustment.

[Risk] Tests in api.test.ts may pass `null` for rent/bedrooms/bathrooms expecting it to be valid.
→ [Mitigation]: Review test fixtures and replace explicit nulls with 0 where they represent "unpopulated" values.
