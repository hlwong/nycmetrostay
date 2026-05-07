# NYCMetroStay — Project Memory

Persistent context for agent sessions. Decisions, patterns, and deferred items that survive session boundaries. Not an OpenSpec change — just thinking memory.

---

## Format Spec (for agents writing new sections)

Add a new section when exploration surfaces recurring themes, trade-offs worth remembering, or enhancements explicitly deferred. Keep it under ~40 lines; split into a new section if it grows longer.

```markdown
## <Topic Name>

**Discussed**: YYYY-MM-DD  
**Status**: Deferred | Active | Resolved | Obsolete

### Why [deferred/important/etc.]

Brief rationale — e.g., "scale-dependent value," "blocked by X," "low ROI for v1."

### Details or Gaps (use a table when there are multiple items)

| # | Item or Decision | Status | Notes |
|---|------------------|--------|-------|
| 1 | ...              | Deferred | ...   |

### Enhancement directions (when exploring alternatives)

```
A: Approach A   → Description. Risk level.
B: Approach B   → Description. Trade-offs.
C: Approach C   → Description. When to consider.
```

### Decision log

- **When to revisit**: Trigger event or condition
- **Trigger event**: What changes would make this worth doing now
```

**Rules:** One topic per section, one MEMORY.md file. Use tables for scanability. Include a status field so future sessions can triage quickly. Update on exploration, not implementation.

---

## Workbench Blind Spots (Deferred Enhancements)

**Discussed**: 2026-04-20  
**Status**: Deferred until after v1 validation with real users

### Why deferred? Scale-dependent value

The workbench is a flat matrix: rows = comparison dimensions, columns = apartments. This works well for 3–4 apartments because the human brain does spatial comparison natively. At 8+ apartments, cognitive overload hits and you'd need grouping/clustering views. Since v1 users will likely stay in the small-N range (~3-4), these enhancements are not urgent.

### Blind spots identified

| # | Gap | Enhancement Idea |
|---|-----|------------------|
| 1 | No temporal awareness (score deltas) — when data refreshes, scores shift but board shows no change indicators | Add "score delta" row with ↑↓ arrows since last refresh |
| 2 | No derived metrics — `rent` + `squareFeet` exist but no price-per-sq-ft row | Add "$/sqft" computed row in workbench.ts |
| 3 | No geographic grouping — sorted by one scalar, not grouped by area | Neighborhood tag or auto-detect from address; group-by-neighborhood view mode |
| 4 | No profile clustering — apartments with different scores but similar profiles aren't grouped | Cluster view using commute+subway+poi similarity |
| 5 | No multi-dimensional tradeoff view — can't see price↔commute surfaces | Scatter plot or parallel coordinates (only useful at scale) |
| 6 | No confidence-aware grouping — confidence pills exist but don't guide decisions | Priority queue for refreshing medium-confidence apartments next |

### Enhancement directions

```
A: Additive     → Extend the spreadsheet. Low risk. Just add rows/controls.
                  Candidates: price/sqft, score delta, neighborhood tag

B: New view mode→ Cluster/scatter layout. Higher risk. Needs new UI components.
                  Solves grouping fundamentally. Only useful at scale.

C: Temporal     → Track change over time. Backend snapshots + diff UI.
                  Makes the board "smarter" regardless of scale.
```

### Decision log

- **When to revisit**: After v1 is tested with real users and we see if apartment counts grow beyond 4–5
- **Trigger event**: User complaints about "too many apartments to compare" or "can't see patterns across options"

## Pressure Test Completion

**Discussed**: 2026-05-07
**Status**: Resolved

### Summary

All 8 pressure test OpenSpec changes implemented, QA-validated, and archived across 4 phases (~277 tasks total). Final state: 31/31 OpenSpec, 172 tests (17 files), tsc clean, all archives in `openspec/changes/archive/2026-05-07-*`.

### Key architectural outcomes

- **ResizablePanelGroup** split view for DataTable+MapViewport (replaced absolute positioning)
- **getStatusBadgeVariant()** extracted to `src/lib/status-utils.ts` — typed Badge variant union, used across all comparison surfaces
- **limitCompareSelection()** extracted to `src/utils/compare.ts` — shared compare-set max logic
- **Best Score fallback**: `finalDecisionScore ?? searchFitScore ?? 0` for apartments without finalDecisionScore
- **Phase 4 a11y**: tooltips on all interactive surfaces, ⌘K/Esc kbd hints, disabled button classes verified

## Post-Pressure-Test Layout Issues

**Discussed**: 2026-05-07
**Status**: Deferred

### Why deferred

Both issues are viewport-dependent (1280-1440px laptop widths). The primary desktop experience at 1654px+ is solid. Real-user usage patterns will determine whether these are blockers or edge cases.

### Findings

| # | Issue | Root Cause | Suggested Fix |
|---|-------|-----------|---------------|
| 1 | Sidebar filters (Bedrooms, Cost, Amenities, Transit, Exclusions) invisible | ScoringConfigPanel accordion expands to 753px+ with no `max-height` constraint, pushing other sections out of scrollable area | Add `max-height` with `overflow-y-auto` to ScoringConfigPanel, or make sidebar sections scrollable independently |
| 2 | DataTable squashed at laptop widths | ResizablePanel defaultSize={35} leaves too little width for table columns | Adjust split ratio (e.g., 45/55) or add min-width breakpoints |

### Decision log

- **When to revisit**: If real users report being unable to find sidebar controls, or if the DataTable becomes unusable at common laptop sizes
- **Trigger event**: Bug report, user feedback, or observed usage at <1440px widths
