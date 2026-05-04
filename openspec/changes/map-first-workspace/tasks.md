## 0. Delivery gates

- [ ] 0.1 Freeze the browse/detail slide-over and selection lattice before compare or POI polish work starts.
- [ ] 0.2 Land the map contract and source-state labels before compare redesign or map polish expands further.
- [ ] 0.3 Keep the current compare surface familiar while the browse/detail and map-contract phases land.

## Pressure-test baseline (already met in current frontend-v2)

- search and filtering are interactive
- row selection and pin selection stay in sync
- compare gating works and compare opens as a separate surface
- quick add creates a new row and selects it immediately
- double-click opens a read-only detail drilldown

## 1. Shell and state model

- [x] 1.1 Replace the top-level board/map tab split with a three-pane desktop workspace shell.
- [x] 1.2 Define separate shell state for focused apartment, compare-set membership, property-sheet visibility, quick-add visibility, and compare mode entry/exit.
- [x] 1.3 Keep the shell apartment dataset as the canonical source for list rows, property sheet data, and compare state.

## 2. Results pane

- [ ] 2.1 Add a dense left-side results pane with compact apartment rows.
- [ ] 2.2 Ensure default results rows keep address, workflow status, rent, beds/baths, commute, and best available score primary, with confidence and provenance treated as secondary metadata.
- [x] 2.3 Keep apartments without coordinates visible and selectable in the results pane.
- [ ] 2.4 Add resizable or collapsible desktop behavior for the results pane without removing it from the default layout.
- [ ] 2.5 Use an explicit compare toggle affordance in rows instead of a generic checkbox selection pattern.
- [ ] 2.6 Apply the agreed keep / rename / hide terminology to the results pane, property sheet, compare mode, and POI labels so the UI stays intent-based rather than implementation-based.

## 3. Property sheet and edit mode

- [ ] 3.1 Replace the current default drill-down interaction with a read-first docked property sheet.
- [ ] 3.2 Add grouped sections for overview, decision, location, home details, notes/review, and data provenance.
- [ ] 3.3 Add a compact nearby-places table inside the `Location` section for the selected apartment.
- [ ] 3.4 Expose `Show on map` and `Open in Google Maps` actions for POI rows in that table.
- [x] 3.5 Make edit an explicit mode switch inside the property sheet instead of the default selection behavior.
- [ ] 3.6 Replace modal-drawer keyboard assumptions with persistent-sheet keyboard behavior and focus return rules.

## 4. Quick add

- [x] 4.1 Add a lightweight quick-add flow with `address` required.
- [x] 4.2 Include optional `listingUrl`, `rent`, `bedrooms`, and `bathrooms` fields directly in quick add.
- [x] 4.3 Select the newly created apartment immediately after quick add and route the user into the property sheet for optional follow-up edits.
- [ ] 4.4 Preserve unknown numeric fields and explicit pending map/location states instead of collapsing them into zero-like defaults.
- [x] 4.5 Keep quick add correct even when no automatic follow-up enrichment succeeds.

## 5. Map interaction

- [ ] 5.1 Keep the map as the primary center-pane surface and synchronize row selection with pin selection.
- [ ] 5.2 Make route and POI overlays contextual to the selected apartment instead of always-on global clutter.
- [ ] 5.3 Ensure apartments without coordinates show explicit non-map states rather than silently disappearing from the workspace.
- [ ] 5.4 Restrict default POI overlays to the selected apartment and keep map popovers lightweight.
- [ ] 5.5 Add Google Maps handoff from map POI popovers.
- [ ] 5.6 Keep nearby-place row actions backed by the existing raw POI shape in v1 rather than implying routed walking minutes or ratings.
- [ ] 5.7 Add explicit viewport behavior so map pan/zoom does not rewrite the results pane without a `Search this area` style action.
- [ ] 5.8 Ensure raw nearby-place rows use distance-based wording rather than fake walk-time precision.

## 6. Compare mode

- [ ] 6.1 Add an explicit `Compare selected` entry point for small selected sets.
- [x] 6.2 Keep the current compare surface separate from the browse/property-sheet slide-over.
- [ ] 6.3 Start compare mode with a curated subset of rows and allow expansion to the full comparison attribute set within the existing compare surface.

## 7. Regression coverage

- [ ] 7.1 Add tests for row/pin/property-sheet synchronization.
- [ ] 7.2 Add tests for quick-add with partial apartment data.
- [ ] 7.3 Add tests for apartments without coordinates remaining visible in the results pane.
- [ ] 7.4 Add tests for compare entry, the existing compare surface, and exit behavior without collapsing the browse/property-sheet slide-over.
- [ ] 7.5 Add tests for property-sheet nearby-place rows, `Show on map`, and Google Maps POI handoff behavior.
- [ ] 7.6 Add tests that browse rows keep primary and secondary metadata separated, and that quick-add unknown values remain explicit rather than rendering as false precision.
- [ ] 7.7 Add tests that focused apartment state and compare-set state remain distinct.
- [ ] 7.8 Add tests for non-modal property-sheet keyboard behavior and transient overlay dismissal order.
- [ ] 7.9 Add tests for the explicit compare affordance and for supported desktop-width layout behavior.
- [ ] 7.10 Add tests that selection, compare membership, mode, map source state, and location completeness stay distinct across browse, filter, preview, and compare flows.

## 8. Verify

- [ ] 8.1 Run `cd frontend-v2 && npm test`.
- [x] 8.2 Run `cd frontend-v2 && npm run build`.
- [ ] 8.3 Run `rtk openspec validate --type change map-first-workspace`.

## 9. Interaction contract freeze

### Must decide before backend

[x] 9.1 Sidebar search is local-only against the current cached apartment list.
[x] 9.1a Clearing the search field (empty string) SHALL restore all apartments matching remaining active filters.
[x] 9.2 Cost is a 100-step slider with no typed input in v1.
[x] 9.3 Bedrooms, cost, sort, and secondary filter groups are all real controls.
[x] 9.4 Compare selection keeps the most recent 3 checked apartments; checking a 4th drops the oldest selection (FIFO queue).
[ ] 9.5 Add and edit use one sheet with an explicit mode switch, exposed from the selected apartment sheet header.
[ ] 9.5a Row-menu `Edit` shortcuts are removed in v1 so the sheet header remains the only edit entry point.
[x] 9.10 Selection, compare membership, mode, map source state, and location completeness remain separate axes and do not silently rewrite one another.

### Can defer

[x] 9.6 Add apartment requires only `address`; duplicate addresses are rejected before save.
[x] 9.7 `Recenter` centers the selected apartment when one exists, otherwise it fits the filtered set; `Toggle pins` hides unselected pins; blank-map click clears selection; pin hover shows only a lightweight preview.
[x] 9.8 `Save filter set` persists locally in the browser for now.
[x] 9.9 Export remains deferred in v1.
