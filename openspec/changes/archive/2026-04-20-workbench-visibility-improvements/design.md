## Context

The current `confidence()` function in `backend/internal/scoring/scoring.go` counts how many major inputs (commute, subway, grocery/pharmacy) have non-zero values but ignores the Provider field that distinguishes route-based results from haversine fallbacks. The spec requires "High confidence SHALL mean all major scoring inputs were available without fallback" — currently impossible to verify since fallback data and real data both appear as positive numbers.

On the frontend-v2 side, the workbench shows commute minutes and points but not the destination/arrive-by time that defines the commute scenario. Users must navigate away from the board to check preferences for this context. Similarly, POI categories in the collapsed section are displayed uniformly without distinguishing grocery/pharmacy (scoring-critical) from bodega/shopping/etc. (context-only).

## Goals / Non-Goals

**Goals:**
- Make confidence() inspect Provider fields to detect fallback usage
- Add "Commute scenario" row to comparison board showing destination + arrive-by time
- Visually distinguish scoring-critical POI categories from context-only ones in collapsed section
- Show current preferences values (arrive-by hour/minute) as visible labels

**Non-Goals:**
- Changing commute routing logic or adding new providers
- Modifying the Location Fit scoring bands or normalization
- Adding more sort/filter dimensions beyond what exists
- Backend API changes — all modifications are internal to scoring and UI rendering

## Decisions

1. **Provider field inspection in confidence()**
   - Each result struct (`CommuteResult`, `SubwayScoringResult`, `POIScoringResult`) already has a `Provider` string field populated at fetch time (e.g., `"google_directions"`, `"route-based"`, `"overpass"`).
   - Decision: Check if Provider contains "route" or is not haversine-derived. Route-based providers = High; any non-route-based with data = Medium.
   - Rationale: Minimizes new fields — leverages existing `Provider` strings already captured in the integration layer.

2. **Commute scenario row as a new defaultVisibleRows entry**
   - Decision: Add "commuteScenario" to `defaultVisibleRows` array in `data.ts`, with corresponding label and render logic in `App.tsx`.
   - Rationale: Keeps the row alongside other commute-related data (commute minutes, subway) so users can see both the scenario definition and its result.

3. **POI category distinction via CSS class + muted styling**
   - Decision: In the collapsed POI context section, apply a `.context-only` CSS class to non-scoring categories. Use existing UI patterns (muted text color or small label).
   - Rationale: No new components needed — just conditional rendering based on category name membership in a `scoringCategories` set (`["grocery", "pharmacy"]`).

4. **Arrive-by display as labels alongside inputs**
   - Decision: In the PreferencesPanel, show formatted arrive-by time (e.g., "9:00 AM") above or beside the hour/minute input fields.
   - Rationale: Users configure once and forget — visible labels reduce cognitive load when reviewing settings.

## Risks / Trade-offs

- **[Risk]** Provider strings are inconsistent across providers (`"google_directions"` vs `"route-based"` vs `"overpass"`).
  **Mitigation**: Define a simple check: if Provider contains "route" or equals specific known route-based values, treat as non-fallback. Haversine-derived results have no Provider string set (empty) — so empty Provider = fallback/missing.

- **[Risk]** Adding commute scenario row pushes existing rows down on narrow screens.
  **Mitigation**: The workbench is desktop-first per spec; default rows already exceed typical viewport height. New row adds minimal vertical space (~30px). Users can collapse softer POI context to compensate.

- **[Risk]** Context-only POI styling might be too subtle for users to notice.
  **Mitigation**: Use both color (muted) and a small "context" badge/label for categories that don't affect scoring. Test with actual user data before finalizing.

## Migration Plan

1. Backend: Update `confidence()` function — zero API change, only affects the Confidence field on apartment objects
2. Frontend-v2: Add commute scenario row — new defaultVisibleRows entry + renderCell case
3. Frontend-v2: POI category styling — conditional CSS class in collapsed section rendering
4. Frontend-v2: Arrive-by display — add labels to PreferencesPanel inputs
5. All changes are additive or internal — no breaking API or data model changes

## Open Questions

- Should the commute scenario row show a truncated address if it's very long, or always show full text?
- What CSS classes already exist for "muted" styling that we can reuse for context-only POIs?
- Should confidence fallback detection also consider `Summary` fields (which mention "haversine") as an alternative to Provider strings?
