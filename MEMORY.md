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
