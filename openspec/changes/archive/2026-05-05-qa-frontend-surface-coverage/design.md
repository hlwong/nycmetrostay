## Context

The Chrome DevTools MCP QA validation template (`openspec/QA-validation-template.md`) was standardized after several frontend changes were completed and archived. The template defines when to generate QA tasks (any change with user-facing UI interactions), how to structure them (phases, MCP tool mapping, failure tracking), and what tools are available (25 Chrome DevTools MCP tools surveyed against this project).

Five completed frontend changes were archived without QA validation, leaving the following surfaces untested: sidebar filters (search, sort, bedrooms, amenities, cost), workspace interactions (create/edit sheet, datatable, export), compare sheet (layout, focus, close), and cross-cutting concerns (dark theme, empty states, Lighthouse a11y/perf).

This change does NOT cover slider behavior (handled by `fix-slider-clamp-crossover` QA) or map interactions (covered by `map-viewport-interaction` QA).

## Goals / Non-Goals

**Goals:**
- Create a consolidated QA validation suite covering all untested frontend interactive surfaces.
- Execute all scenarios via Chrome DevTools MCP against the live `frontend-v2` dev server.
- Document any bugs discovered for follow-up changes.
- Provide visual evidence (screenshots) for each scenario.

**Non-Goals:**
- Fix any bugs discovered during QA. This is validation-only.
- Cover map pin/POI interactions (already has QA in `map-viewport-interaction`).
- Cover slider behavior (already has QA in `fix-slider-clamp-crossover`).
- Run vitest unit tests (these are integration/interaction tests, not unit tests).
- Mobile viewport testing (desktop-only per project scope).

## Decisions

### Decision 1: One consolidated QA file vs. per-surface files
**Choice:** One consolidated `qa-validation-tasks.md` with 4 phases.

**Rationale:** Multiple small QA files would add maintenance overhead without benefit. The surfaces are all tested against the same running app instance, so a single execution session is efficient. Phase grouping provides logical separation without file fragmentation.

### Decision 2: QA tasks reference original specs, not new spec
**Choice:** QA scenarios reference the original archived change specs and proposal requirements, not just the new `frontend-qa-coverage` spec.

**Rationale:** The QA scenarios verify behavior defined in the original changes (e.g., "sidebar search SHALL filter listings" from `interactive-map-view`). The `frontend-qa-coverage` spec defines coverage requirements (which surfaces, how many scenarios, passing criteria), not behavioral requirements.

### Decision 3: No code changes in this change
**Choice:** This is a pure validation change. No source code modifications.

**Rationale:** The purpose is to establish a QA baseline for existing surfaces. Bugs found become separate `fix(...)` changes. Mixing validation and fixes would blur scope and make it unclear whether a QA failure is a pre-existing bug or a regression from the change itself.

### Decision 4: Lighthouse audit for a11y/perf baseline only
**Choice:** Run `lighthouse_audit(mode=snapshot)` for accessibility, best practices, and SEO. Skip performance trace.

**Rationale:** The performance trace requires a full navigation reload and measures page load metrics (LCP/CLS). This is more appropriate for a dedicated performance change. A snapshot-mode Lighthouse audit provides an a11y baseline with lower overhead.

## Risks / Trade-offs

- **[Risk] QA execution finds many pre-existing bugs** → Mitigation: Document each failure in the QA report with evidence and root cause hypothesis. Create follow-up fix changes prioritized by severity.
- **[Risk] Surface behavior differs from archived spec intent** → Mitigation: QA scenarios test against current behavior, not historical spec text. If current behavior is acceptable, document as "spec drift" rather than "bug."
- **[Risk] MCP tool limitations (Leaflet canvas, React fiber access)** → Mitigation: Use established workarounds: `evaluate_script` with synthetic events for canvas, snapshot diffing for React state inference.

## Open Questions

- Should QA failures block archiving this change, or should the change archive regardless with failures documented for follow-up? (Template says "No task may be skipped without documented justification" — this implies failures should be documented but don't necessarily block archive.)
