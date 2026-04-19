## Context

Two completed changes established the intended scoring model and cache split, but one behavior gap remains around POI-radius preference updates, and one migration gap remains around legacy shared payload fallback.

The goal here is contract clarity, not score-formula redesign.

## Goals / Non-Goals

**Goals:**
- Make POI-radius preference behavior explicit and deterministic.
- Preserve stable ranking while allowing users to keep prior display context visible.
- Bound legacy fallback behavior so score/display coupling cannot silently persist.
- Require contract-level tests for stale-context and split-cache isolation.

**Non-Goals:**
- Change scoring bands, weights, or the `Search Fit` model.
- Introduce background refresh.
- Add provider changes or new external integrations.

## Decisions

### 1. Radius changes mark display context stale without deleting prior display payload

When POI-radius preference changes, the system keeps existing display context payload and timestamp, and marks it stale by radius mismatch.

The UI can continue showing context with clear stale messaging until explicit POI refresh updates the display payload for the selected radius.

Why: this preserves comparison continuity during preference iteration and matches existing UI messaging intent.

### 2. Scoring remains fixed and independent from radius changes

Radius changes do not alter score-driving location inputs. `Location Fit` remains unchanged unless scoring-relevant source inputs change or explicit refresh occurs.

Why: preserves ranking stability and aligns with prior scoring contract.

### 3. Legacy shared payload fallback is transitional and bounded

Dedicated scoring/display payloads remain the source of truth. Legacy shared payload fallback is only allowed when dedicated scoring payloads are absent for an apartment.

Once an apartment has dedicated scoring payload data from refresh, scoring must ignore legacy shared payload fields.

Why: allows safe migration for older records while converging to strict split-cache semantics.

### 4. Invalidation semantics differentiate stale marking vs deletion

- Address/geocode changes: clear location-derived payloads (data is no longer geographically valid).
- Commute-setting changes: clear commute payload only.
- POI-radius changes: preserve display payload but mark stale by mismatch with selected radius.

Why: makes refresh behavior predictable and prevents accidental data loss for display context.

## Risks / Trade-offs

- [Showing stale context can be misread as current preference context] -> Require explicit stale labeling with cached vs selected radius.
- [Bounded fallback period can hide migration bugs if not tested] -> Add explicit tests for "fallback allowed only before split refresh" and "ignore legacy after split payload exists".
- [More explicit cache semantics add complexity] -> Keep rules narrow and tied to existing payload/timestamp fields.

## Migration Plan

- No destructive migration required.
- Existing apartments with only legacy payload remain readable under transitional fallback.
- Apartments converge to strict split behavior after split payload refresh.

## Open Questions

- Should a future hardening change remove legacy fallback entirely after an explicit migration step?
