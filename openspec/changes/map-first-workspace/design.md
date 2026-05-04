## Context

The current app shell is organized around a `Board` tab and a `Map` tab. In practice, that creates two different cognitive models:

- a spreadsheet-style comparison board for ranking and editing
- a control-heavy map tab for spatial inspection

The desired workflow is simpler:

```text
browse area
  -> inspect apartment
  -> shortlist / reject / compare / edit
  -> return to browse
```

That workflow is closer to a map-first housing-search product than to a desktop scoring console. The redesign should preserve the current evaluation model and data richness, but redistribute them into a workspace that keeps geography, inventory, and apartment detail visible at the same time.

This change does not replace shell/map contract hardening. It assumes the shell apartment list remains canonical and that map data is reconciled against that shell state.

## Goals / Non-Goals

**Goals:**
- Make the map the primary workspace surface on desktop.
- Keep the apartment inventory visible in a dense, always-available results pane.
- Keep the selected apartment visible in a persistent right-side property sheet.
- Separate browse/read interactions from edit interactions.
- Preserve compare functionality as an explicit mode for small selected sets.
- Make quick-add fast enough to capture leads without forcing the full edit form.

**Non-Goals:**
- No mobile interaction model in this iteration.
- No card/image-heavy real-estate marketing layout.
- No new listing-photo model.
- No frontend-v2 map-vendor migration decision in this change.

## Decisions

### 1. The primary desktop shell is a three-pane workspace

The first version should use:

```text
left   = results pane
center = primary map canvas
right  = persistent property sheet
```

Rationale:
- This keeps inventory, geography, and apartment detail visible simultaneously.
- It avoids the current board/map mode switch cost.
- It matches the real browse loop better than a tab split.

### 1a. Focused apartment and compare set are separate state concepts

The workspace should not reuse a single generic selection model for all actions.

The first version should keep distinct state for:
- `focusedApartmentId`: the apartment currently driving the property sheet and contextual map overlays
- `compareApartmentIds`: the small set chosen for compare mode
- transient map state such as selected POI or viewport prompt visibility

Row click and pin click should primarily update `focusedApartmentId`.
Compare selection should be an explicit secondary action that does not replace focused browsing context.

Rationale:
- The current board's checkbox selection model is optimized for batch refresh, not spatial browse plus side-by-side comparison.
- Overloading one state bucket for focus, compare, and operations will make the new shell ambiguous quickly.

### 2. The left pane uses dense list rows, not a literal comparison table

The results pane should not attempt to render the full board's multi-column matrix. It should use compact apartment rows with a small, repeatable structure:

```text
Address + workflow chip
secondary provenance/source line
rent + beds/baths + commute
score + confidence
minimal actions
```

Rationale:
- A literal table does not fit cleanly once the map and property sheet both have dedicated space.
- Dense rows preserve scanability without recreating spreadsheet overload.

### 3. The shell apartment dataset remains canonical

The shared shell apartment list should drive:
- results rows
- property sheet contents
- compare selection
- edit state
- map selection identity

Map DTO data remains enrichment for:
- pins
- route overlays
- POIs
- location freshness and spatial context

Rationale:
- The shell apartment already contains rent, beds, baths, workflow, confidence, notes, and scores.
- The current map DTO is intentionally narrower and should not become the browse/detail source of truth.

### 4. The property sheet is read-first; edit is explicit

Selecting a property should open or update a read-first property sheet. Edit mode should be an explicit action inside that sheet, not the default state of drill-down.

The property sheet should be persistent until the user closes it or changes selection.

Rationale:
- The current form-heavy drawer is useful for editing, but too heavy for browsing.
- Users need a stable decision surface, not an edit modal, when inspecting apartments during map exploration.

### 4a. The property sheet is persistent but not modal

Because the property sheet is a persistent slide-over / docked workspace pane rather than a modal drawer, it should not use the current focus-trap model as its default interaction contract.

The first version should assume:
- the results pane, map, and property sheet are all reachable without modal focus trapping
- keyboard focus remains local to the control the user is operating, rather than being forcibly captured by the sheet
- `Escape` closes transient overlays such as POI popovers first and exits compare mode before it closes the property sheet
- closing the property sheet should return focus to the originating row or map pin when possible

Rationale:
- A persistent docked sheet is part of the workspace, not an interruptive dialog.
- Reusing the current drawer's modal keyboard behavior would make the three-pane shell feel heavier than intended.

### 5. Quick add is a lightweight lead-capture flow

Quick add should collect:
- `address` (required)
- `listingUrl` (optional)
- `rent` (optional)
- `bedrooms` (optional)
- `bathrooms` (optional)

After save:
- the apartment row appears immediately in the results pane
- the row becomes selected
- the property sheet can open for richer follow-up edits
- the pin appears only when coordinates exist

Rationale:
- Address is the only mandatory identity field.
- Rent and beds/baths are part of the minimum useful browse identity and should be captureable immediately.

### 5a. Quick add uses explicit pending states instead of implicit enrichment

Creating an apartment through quick add should create a canonical, browsable apartment immediately even when location context is incomplete.

The first version should assume:
- numeric fields that are not supplied remain semantically unknown
- geocoding, commute, subway, and nearby-place context may all be absent after save
- the row and property sheet must explain missing context directly rather than inferring that it is still loading

The property sheet should support explicit pending or absent states such as:
- `Not on map yet`
- `Commute not available yet`
- `Nearby places not loaded yet`

The first version should not depend on automatic multi-domain refresh after create. Best-effort geocoding may still happen, but the UX must remain correct if no follow-up enrichment succeeds.

Rationale:
- Quick add is useful only if partially known apartments can be treated honestly as first-class inventory.
- Silent background enrichment is too unreliable to be the user's primary mental model.

### 6. Compare remains a familiar secondary surface

The current board's strongest behavior is side-by-side comparison. That should survive as a separate compare surface that users can enter explicitly from the workspace selection state.

In the first version:
- compare keeps its current interaction shape rather than being redesigned alongside browse/detail
- browse selection and compare membership remain separate
- the map remains visible while compare is shown

Rationale:
- Compare is still critical, but the browse/detail rewrite should not force a second compare redesign.
- Preserving the existing compare surface reduces risk while the new persistent slide-over establishes the primary browsing flow.

### 7. Routes and POIs are contextual, not globally on by default

The map should default to clear pins and low clutter. Route and POI overlays should appear in response to apartment selection and detail context rather than rendering as always-on global map chrome.

Rationale:
- Users need map legibility first.
- Current always-visible map controls and overlays make the map feel like a second dense dashboard.

### 8. The property sheet owns detailed POI exploration

The property sheet's `Location` section should include a compact nearby-places table for the currently selected apartment.

The table should:
- be scoped to one apartment only
- default to `grocery`, `pharmacy`, and `subway`
- allow secondary categories to expand on demand
- expose `Show on map` and `Open in Google Maps` actions for each row

Map POI popovers should stay lightweight and primarily confirm spatial context rather than becoming the main POI browsing surface.

Rationale:
- POIs are supporting evidence for an apartment, not a first-class global browse target.
- A compact table is better for repeated nearby-place rows than cards or a fourth persistent workspace pane.
- Moving POI browsing into the property sheet keeps the map clean while still preserving detailed local context.

### 8a. Nearby-place rows use the existing raw POI contract in v1

The first version should not imply richer nearby-place metadata than the current backend actually provides.

V1 nearby-place rows should be derived from the existing raw POI payload and support:
- `category`
- `name`
- straight-line `distanceM` or a frontend-v2 display derived from that distance
- coordinates for `Show on map` and `Open in Google Maps`

V1 nearby-place rows should not require:
- routed walking minutes
- user ratings
- review counts
- provider-specific business metadata

Apartment-level summary metrics such as nearest grocery/pharmacy/subway minutes can still appear above the table from the canonical apartment `computed` fields, but those summary metrics are separate from raw nearby-place rows.

Rationale:
- The current backend already supports apartment-level location summaries and raw POI points.
- Pretending raw POIs carry richer semantics would create an immediate frontend-v2/backend contract drift.

### 9. Apartments without coordinates remain first-class in the results pane

An apartment without coordinates should still be fully visible and selectable in the results pane and property sheet. The system should explain that it is not yet shown on the map rather than treating it as absent.

Rationale:
- Quick-added or partially refreshed apartments will often be incomplete.
- The list is the canonical inventory, not the map pin set.

### 10. Browse rows keep a strict visual hierarchy

The default browse row should optimize for scanability, not completeness.

Always-visible row content:
- address
- workflow status
- rent
- bedrooms / bathrooms
- commute summary
- best available score

Secondary or selected-row-only content:
- listing source / provenance
- confidence
- quick actions beyond a minimal compare/select affordance

The default row should not include:
- detailed notes
- POI details
- freshness timestamps
- multiple competing pills with equal visual weight

Rationale:
- The row is a browse surface, not a mini property sheet.
- If secondary metadata is always loud, the results pane recreates the density problem the redesign is trying to remove.

### 10a. Compare uses an explicit toggle affordance, not a generic checkbox

The first version should not reuse the current board's generic checkbox selection pattern for compare intent.

Compare membership should be expressed through an explicit affordance such as:
- `Compare` / `Added` toggle in the row
- matching compare toggle in the property sheet

The affordance should read as a secondary decision action rather than a batch-operations checkbox.

Rationale:
- Generic checkboxes imply bulk operations and make it too easy to conflate compare state with focused browsing state.
- Compare is a deliberate user intent, not the default meaning of row selection in a map-first workspace.

### 11. Map viewport changes do not automatically rewrite the results pane

The first version should keep the canonical results pane stable while the user pans or zooms the map.

Map movement may surface an explicit viewport affordance such as `Search this area`, but it should not automatically replace the current results pane contents on every viewport change.

If a viewport-scoped mode is introduced later, it should be explicit and reversible, and apartments without coordinates must still remain discoverable from the canonical inventory.

Rationale:
- Automatic list rewrites create thrash and weaken the map-first workspace's sense of stable inventory.
- The workspace is evaluating saved apartments, not just discovering search results from a remote map service.

### 11a. The first version targets a minimum supported desktop width

The first version should explicitly target desktop widths of `1280px` and above.

Within that range:
- the results pane remains present by default
- the property sheet remains present by default
- both side panes may narrow, but neither should collapse into a separate mobile-style navigation model

The design should assume a rough pane budget such as:
- results pane: `280px` to `360px`
- property sheet: `340px` to `420px`
- map takes the remaining central space

Widths below the minimum supported desktop width are outside the primary scope of this change and should not drive the shell model.

Rationale:
- "Desktop-only" is too vague without a concrete lower bound.
- The shell needs a realistic width budget so the row hierarchy and property-sheet density stay defensible.

### 12. Raw nearby-place rows must not imply routed walk-time precision

Because v1 nearby-place rows are backed by raw POI points and straight-line distance, the UI should not label those rows as routed walk times.

Acceptable v1 row language includes:
- distance-based wording
- generic nearby-place wording

V1 row language should avoid:
- `x min walk` phrasing for raw POI rows
- copy that implies the POI row was computed from routing when only straight-line distance is available

Apartment-level summary metrics may still use computed minutes when those are derived from the canonical apartment scoring/context fields.

Rationale:
- This preserves honesty in the location contract.
- Raw POI rows and apartment-level location summaries should not be conflated.

## UX pressure test and terminology guardrails

The workspace should stay legible to users by favoring intent-based language over internal model language.

### Keep
- sidebar filters
- results pane
- row click selects apartment
- map pin click selects apartment
- read-first property sheet
- explicit edit mode
- quick-add flow
- compare mode for a small set
- "Focus this apartment"
- "Show on map"

### Rename
- `Commute scenario` -> `Commute`
- `Not configured` -> `Not set`
- `Display-only POI context` -> `Nearby places`
- `Context-only POIs` -> `Nearby places`
- `Scoring-critical POIs` -> `Counts toward score`
- `Cached context` -> `Showing previous radius`
- `Compare selected` can remain the explicit action name; `Compare` is acceptable as the compact button label

### Stable state labels
- `Active`
- `Filtered view`
- `Local preview`
- `No backend snapshot`

### Hide
- cache identity sets
- reconciliation metadata
- requested / missing apartment IDs
- legacy payload fallback language
- shell / map contract language
- scoring-vs-display cache mechanics

### Principle
Only surface the minimum state vocabulary needed for decision-making:
- selected
- compared
- editing
- previewing
- showing previous radius

Anything that sounds like backend plumbing should remain implementation detail unless it is directly required to resolve an error state.

### Delivery phases
1. **Browse/detail shell** — persistent slide-over, selection lattice, quick add, and location completeness
2. **Map contract** — shell-scoped map data, source-state labels, Leaflet-owned rendering, and refresh scoping
3. **Compare/POI polish** — keep the current compare surface familiar and refine nearby places / handoff actions

### Workspace state lattice
The workspace should keep five axes mostly independent:

```text
1) Selection
2) Compare set
3) Mode
4) Map source state
5) Location completeness
```

Allowed couplings:
- selection drives the property sheet and the highlighted pin
- compare membership does not replace selection
- mode may replace the right pane but should preserve selection and compare membership
- map source state may change with filters or backend sync without mutating selection
- location completeness may say `Not on map yet` without changing map source state

Forbidden couplings:
- compare selection must not replace the selected apartment
- filtering must not silently rewrite selection or compare membership
- map source errors must not clear apartment selection
- `Local preview` must not imply demo geometry

## Pressure-test baseline (current frontend-v2)

Already met in the live app:
- search and filtering are interactive
- row selection and pin selection stay in sync
- compare gating works and compare opens as a separate surface
- quick add creates a new row and selects it immediately
- double-click opens a read-only detail drilldown

Still missing or not yet aligned:
- add/edit are modal dialogs instead of a persistent docked sheet
- compare still reads like a dialog/table surface instead of a familiar secondary workspace pane
- compare action wording is still too mechanical (`Compare checked`)
- the map source-state lattice (`Local preview`, `No backend snapshot`, etc.) is not exposed yet
- there is no explicit `Not on map yet` / location-completeness surface for missing coordinates

## Interaction Model

### Browse and select

```text
click row
  -> select apartment
  -> highlight pin
  -> softly center map
  -> update right sheet

click pin
  -> select apartment
  -> highlight row
  -> scroll row into view
  -> update right sheet
```

Compare selection:

```text
activate compare toggle on row or sheet
  -> add/remove apartment from compare set
  -> preserve focused apartment
  -> enable Compare selected when compare set is large enough
```

### Quick add

```text
open quick add
  -> save address (+ optional basic fields)
  -> new row appears selected
  -> property sheet opens
  -> explicit pending states explain missing map/location context
```

### Compare

```text
select 2-4 apartments
  -> choose Compare selected
  -> compare view replaces right sheet
  -> map stays visible
  -> exit compare returns to prior selection
```

### POI exploration

```text
select apartment
  -> reveal selected apartment POIs only
  -> show nearby-places table in Location
  -> click Show on map
  -> highlight POI on the map

click POI dot
  -> open lightweight POI popover
  -> allow Open in Google Maps handoff
```

### Viewport changes

```text
pan / zoom map
  -> map viewport changes
  -> results pane remains stable
  -> optional Search this area affordance appears
  -> user decides whether to scope results
```

## Property Sheet Information Architecture

Top summary:
- address
- rent
- bedrooms / bathrooms
- square feet when available
- best available score
- workflow status
- confidence
- short note

Primary actions:
- shortlist
- reject
- compare
- open in Google Maps
- edit

Sections:
1. `Overview`
2. `Decision`
3. `Location`
   - commute summary
   - essentials/subway summary
   - nearby-places table
4. `Home details`
5. `Notes and review`
6. `Data provenance`

## Sorting and Filtering

Always visible:
- sort
- workflow
- budget
- beds
- baths

Advanced filters:
- must-have state
- key amenities
- max commute
- subway threshold
- score threshold

## Interaction Contract

### Must decide before backend

These decisions are now frozen:

- Sidebar search is local-only against the current cached apartment list.
- Cost is a 100-step slider with no typed input in v1.
- Bedrooms, cost, sort, and the secondary filter groups are all real controls; nothing decorative remains in the sidebar.
- Compare selection keeps the most recent 3 checked apartments. Checking a 4th drops the oldest selection.
- Add and edit use one sheet with an explicit mode switch, exposed from the selected apartment sheet header.
- Row-menu `Edit` shortcuts are not part of v1; they create a second competing entry point and should be removed.
- Add apartment requires only `address`; duplicate addresses are rejected before save.
- `Recenter` centers the selected apartment when one exists, otherwise it fits the filtered set.
- `Toggle pins` hides unselected pins and leaves the selected apartment visible.
- Clicking the blank map clears selection.
- Hovering a pin shows only a lightweight preview.
- `Save filter set` persists locally in the browser for now.
- Export remains deferred in v1.

## Data Contract Notes

- The canonical apartment contract must preserve unknown numeric quick-add fields as unknown semantics rather than conflating them with zero values.
- The nearby-places table depends on two separate sources:
  - canonical apartment `computed` fields for summary location metrics
  - map enrichment POI rows for raw nearby-place entries and map actions
- `stabilize-map-shell-contract` remains the prerequisite for shell-scoped map reads and reconciliation metadata; `map-first-workspace` assumes that hardened map read path exists.
- The shell state model must distinguish focused apartment identity from compare-set membership and from transient map overlay state.
- freshness-related filters

Provider/domain refresh toggles should move out of the main browse shell.

## Risks / Trade-offs

- [Risk] The three-pane shell could feel cramped on smaller laptop widths. -> Mitigation: make the results pane resizable and allow the property sheet to collapse.
- [Risk] Compare mode could become too hidden once the board is no longer the home screen. -> Mitigation: maintain a persistent selected-count affordance and an explicit compare entry point.
- [Risk] The property sheet could drift back into a giant edit form. -> Mitigation: keep read and edit as distinct modes with separate layouts.
- [Risk] Viewport-linked search could create list thrash. -> Mitigation: prefer an explicit `Search this area` style affordance instead of automatic list rewrites on every pan.
- [Risk] Nearby-place tables could grow too large and visually outweigh the apartment itself. -> Mitigation: default to essentials/subway rows, cap the nearest results, and collapse secondary categories behind explicit expansion.

## Migration Plan

1. Introduce the new shell state model: results pane, map selection, persistent property sheet, compare mode.
2. Add a compact results-row view model backed by canonical shell apartments.
3. Split property detail from edit form behavior and add the nearby-places table inside the `Location` section.
4. Introduce quick-add with lightweight required fields.
5. Re-home compare behavior behind explicit selection-driven entry.
6. Tighten map POI behavior so only the selected apartment's POIs appear by default and POI surfaces can hand off to Google Maps.
7. Remove the top-level board/map split once compare mode and property sheet cover the old board's key use cases.

## Open Questions

- None for the current proposal scope. The key product choices for desktop v1 are now fixed:
  - persistent right-side property sheet / slide-over for browse and edit
  - compare remains a separate familiar surface that users can enter explicitly from the browse shell
