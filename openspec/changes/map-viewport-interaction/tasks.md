## 1. Type updates and data model migration

- [ ] 1.1 Replace `markerX`/`markerY` string fields with real `lat`/`lng` number fields in the Apartment type definition (`frontend-v2/src/types.ts` or inline type).
- [ ] 1.2 Add `NearbyPOI` type and `nearbyPOIs?` optional field to Apartment for POI display data (category, name, lat, lng, distanceMeters).
- [ ] 1.3 Update all sample/initial apartment data in App.tsx to include real NYC coordinates instead of fake percentage positions.

## 2. Score dial pin component

- [ ] 2.1 Create `PinScoreDial` wrapper component that takes `score`, optional `selected` boolean, and renders `<AnimatedCircularProgressBar>` with HSL temperature color mapping (`hsl(score/100*120, 70%, 55%)`).
- [ ] 2.2 Implement zoom-dependent pin rendering: score-only dial at zoom ≤ 12; dial + truncated address text at zoom > 12.
- [ ] 2.3 Add plus (+) badge overlay positioned absolutely at top-right of the dial circle, visible only when additional POI radius tiers are available (zoom ≥ 13).

## 3. Map viewport migration to shadcn-map

- [ ] 3.1 Create new `MapViewport.tsx` component using `<Map>` from shadcn-map with OSM tile layer (`<MapTileLayer />`).
- [ ] 3.2 Replace the current percentage-positioned HTML button overlay with real `<MapMarker position={[lat, lng]} icon={...}>` for each apartment pin.
- [ ] 3.3 Wire `onViewportChange` callback to track zoom/bearing/pitch state for zoom-dependent rendering decisions (pin content density, POI labels visibility, plus indicator appearance).

## 4. Browsing-first interaction model

- [ ] 4.1 Update map pin click handler: single click sets `selectedId` and highlights table row WITHOUT opening any drawer/dialog.
- [ ] 4.2 Implement empty space (map container) click handler: clears `selectedId`, removes table row highlight, triggers apartment card fade-out animation.
- [ ] 4.3 Ensure drag/pan events do NOT call the pin click handler (prevent event propagation from Leaflet pan to marker click).
- [ ] 4.4 Implement double-click on selected pin handler: opens `AddApartmentSheet` in "view" mode with that apartment's data.

## 5. Apartment card fade-out animation

- [ ] 5.1 Add CSS keyframes for card fade-out (`opacity: 1 → 0, translateY(0 → 8px)`) to `frontend-v2/src/index.css`.
- [ ] 5.2 Wire the apartment selection card component to apply `.apartment-card--faded` class when `selectedId` transitions from non-null to null.

## 6. Detail slide-over with view mode

- [ ] 6.1 Extend `AddApartmentSheet.tsx` with a third "view" mode alongside existing "create"/"edit".
- [ ] 6.2 In view mode: all fields displayed as read-only text with formatted values (rent → $X,XXX currency format).
- [ ] 6.3 Add secondary-outline "Edit" button near the apartment address header in view mode that triggers inline transition to edit mode on the same mounted sheet component.

## 7. POI display layer with clustering

- [ ] 7.1 Implement `<MapMarkerClusterGroup>` wrapper for transit POI dots, passing transit-colored markers into it.
- [ ] 7.2 Render other category POIs (dining, shopping, parks, healthcare) as individual colored circle markers with 2–3 limit per category.
- [ ] 7.3 Implement radius tier state management: default 400m → expand to 800m on plus click → further expand to 1600m. Filter POI list by selected tier at render time.

## 8. POI labels and legend

- [ ] 8.1 Show transit station name labels only at zoom ≥ 14, positioned next to the dot marker.
- [ ] 8.2 Create fixed-position category legend component rendered in bottom-left corner of map container with colored swatches and category names (transit=blue, dining=orange, shopping=purple, parks=green, healthcare=red).

## 9. Map state labels

- [ ] 9.1 Implement "Active" label badge visible by default when no sort/filter is applied to the board.
- [ ] 9.2 Update label to "Filtered view" when sort order or filter criteria change on the board (sync with existing sort/filter state).
- [ ] 9.3 Ensure three-state shell alignment policy from stabilize-map-shell-contract spec continues to apply (local preview, no backend snapshot, invalid divergent cache).

## 10. CSS and styling polish

- [ ] 10.1 Style the pin score dial wrapper for proper centering within Leaflet marker anchor point.
- [ ] 10.2 Ensure POI legend fixed positioning does not overlap with map attribution controls or other Leaflet UI elements.
- [ ] 10.3 Verify all components work correctly in both light and dark themes (shadcn-map handles theme detection automatically).

## 11. UX refinements from pressure test

- [ ] 11.1 Remove decorative badge bar ("Heat map | Transit layer | Pins"); keep only state label ("Active" / "Filtered view") at top-left of map viewport.
- [ ] 11.2 Add "Add to compare" button on floating apartment card overlay — triggers toast notification when compareSelectedIds[] reaches cap of 3 items.
- [ ] 11.3 Consolidate selected address display: remove from SiteHeader and SectionCards bar (SectionCards removed entirely); single source of truth in floating overlay card.
- [ ] 11.4 Ensure empty-space deselect triggers explicit visual feedback — apartment card fade-out animation (opacity transition) plus table row highlight removal.

## Verify

- [ ] V.1 Run `cd frontend-v2 && npm run build` — verify no TypeScript errors after markerX/markerY replacement with lat/lng.
- [ ] 2. Run `cd frontend-v2 && npm test -- --run src/App.test.tsx`.
- [ ] 3. Run `rtk openspec validate --type change map-viewport-interaction` — all spec requirements must pass.
- [ ] 4. Manual QA: Verify pin click selects without opening drawer, empty space deselects with fade-out, double-click opens detail sheet in view mode, POI dots cluster correctly on dense transit areas, plus indicator appears at appropriate zoom levels.
