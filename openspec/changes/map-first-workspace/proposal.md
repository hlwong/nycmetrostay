## Why

The current frontend-v2 behaves like two competing primary products: a dense comparison board and a separate map tab. That split makes the experience feel operational and admin-heavy instead of spatial and decision-oriented. Users have to move between a spreadsheet-style board for apartment facts and a separate map surface for geography, even though the real workflow is one continuous loop: browse area, inspect a property, decide whether to keep it, then compare a small set of finalists.

The next iteration should make the map the home surface, keep the apartment inventory visible in a dense left-side results pane, and use a read-first slide-over / docked property sheet for drill-down. The current full board remains valuable, but only as an explicit compare surface rather than the default landing surface.

Scope note: the workspace should keep user-facing language intent-based and lightweight; internal cache, reconciliation, and shell/map plumbing concepts should stay hidden unless they are needed to explain an error or stale state. Add/edit should live in a persistent slide-over or docked sheet. Compare should remain a familiar secondary surface for now rather than being redesigned alongside browse/detail. The map state labels should stay aligned with the shell contract: `Active`, `Filtered view`, `Local preview`, and `No backend snapshot`.

Pressure-test note: the current frontend-v2 already satisfies local search/filter, compare gating, row/pin selection sync, quick add, and read-only drilldown, but it still needs the persistent docked sheet, the lighter compare affordance treatment, and the shell/map source-state lattice.

Recommended delivery order:
1. Freeze the browse/detail slide-over and selection lattice.
2. Land the map contract and source-state labels.
3. Polish compare and POI details on top of the stable shell.

## What Changes

- Replace the top-level board/map tab split with a map-first desktop workspace.
- Introduce a permanent left-side apartment results pane with dense rows instead of the current full comparison grid as the home view.
- Introduce a persistent right-side docked property sheet for the selected apartment.
- Treat the current shared apartment dataset as the canonical source for results rows, property sheets, compare state, and map selection.
- Treat map DTO data as enrichment only for pins, routes, POIs, and location context.
- Make apartment drill-down read-first in a persistent slide-over, with edit as an explicit mode switch instead of the default interaction.
- Make quick-added apartments first-class immediately, with explicit pending states for missing map, commute, and nearby-place context instead of implying enrichment is already complete.
- Add a compact nearby-places table inside the property sheet's `Location` section for the selected apartment.
- Define nearby-place rows in v1 from the existing raw POI contract instead of implying richer provider semantics such as ratings or routed walk times.
- Reduce the default results-row payload so address, workflow, rent, beds/baths, commute, and best score stay primary while source/provenance and confidence remain secondary.
- Keep the current compare workflow largely intact while preserving the option to enter it explicitly from the browse shell.
- Add a lightweight quick-add flow with `address` required and `listingUrl`, `rent`, `bedrooms`, and `bathrooms` optional.
- Keep route and POI overlays contextual to the selected apartment instead of always-on global clutter.
- Make POI surfaces support Google Maps handoff for selected nearby places.
- Pressure-test the UX wording so the workspace uses plain-language labels like `Commute`, `Nearby places`, `Compare selected`, and `Local preview` instead of surfacing implementation details.

## Non-goals

- No mobile-first or responsive redesign in this change; this is a desktop workspace redesign.
- No migration of the in-app map renderer to Google Maps JavaScript SDK.
- No photo-gallery or image-card listing experience.
- No new backend tables or persistence model beyond what existing shell and map contracts already provide.
- No backend schema normalization or table breakup as part of this change.
- No public sharing page or embed surface.
- No removal of compare functionality; it is re-scoped, not deleted.

## Capabilities

### New Capabilities
- `map-first-workspace`: defines the desktop shell, interaction model, and state boundaries for browsing, selecting, inspecting, editing, and comparing apartments from a map-first workspace.

### Modified Capabilities
_(none)_

## Impact

- `frontend-v2/src/App.tsx` and shell-level hooks — replace the top-level board/map tab shell with a three-pane desktop workspace.
- `frontend-v2/src/components/MapTab.tsx` and related map state — shift the map into the primary center-pane role and make routes/POIs contextual to selection.
- `frontend-v2/src/components/ApartmentDrawer.tsx` or successor property-sheet components — split read-first detail from edit mode and add a nearby-places table inside the property sheet.
- `frontend-v2/src/hooks/useFilters.ts` and workspace sorting/filtering state — adapt filters and selection semantics to a persistent results pane and explicit compare mode.
- `frontend-v2/src/types.ts` and view models — preserve the shell apartment as the canonical result/detail model while keeping map DTOs enrichment-only.
- `frontend-v2/src/api.ts`, `backend/internal/models/models.go`, and shell/map adapters — tighten nullability and pending-state semantics for quick add plus raw nearby-place row transport.
- `frontend-v2/src/App.test.tsx`, map interaction tests, and compare-flow tests — cover row/pin/detail synchronization, quick-add, and explicit compare mode entry/exit.
- Active map-related changes such as `interactive-map-view` and `stabilize-map-shell-contract` — this change supersedes the board/map top-level shell assumption while depending on shell/map identity hardening rather than replacing it.
