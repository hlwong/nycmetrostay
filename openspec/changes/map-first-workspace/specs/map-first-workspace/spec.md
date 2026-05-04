## ADDED Requirements

### Requirement: The desktop workspace uses a map-first three-pane shell
The system SHALL present the primary desktop apartment workspace as a three-pane shell consisting of a results pane, a primary map canvas, and a selected-apartment property sheet.

#### Scenario: Map-first workspace replaces the board/map tab split
- **WHEN** a user opens the desktop apartment workspace
- **THEN** they land in a map-first shell instead of choosing between separate top-level `Board` and `Map` tabs
- **AND THEN** the workspace keeps apartment inventory, geography, and selected apartment detail visible at the same time

#### Scenario: Results, map, and property sheet remain simultaneously available
- **WHEN** a user browses apartments in the primary workspace
- **THEN** a dense results pane remains available alongside the map
- **AND THEN** the selected apartment can appear in a persistent property sheet without navigating away from the map

#### Scenario: The shell targets a minimum supported desktop width
- **WHEN** the workspace is used at or above the minimum supported desktop width for this change
- **THEN** the results pane, map, and property sheet remain present as part of the default shell
- **AND THEN** the design does not require a mobile-style navigation model to preserve those panes within the supported desktop range

#### Scenario: Focused apartment and compare set remain distinct
- **WHEN** the user focuses an apartment for browsing and also builds a compare set
- **THEN** the focused apartment continues to drive the property sheet and contextual map overlays
- **AND THEN** compare-set membership remains a separate state from focused browsing context

### Requirement: The workspace keeps selection, compare, mode, map source, and location state distinct
The system SHALL keep apartment selection, compare-set membership, UI mode, map source state, and location completeness as separate user-facing concepts.

#### Scenario: Compare selection does not replace browse selection
- **WHEN** the user adds apartments to the compare set
- **THEN** the currently selected apartment remains selected for browsing
- **AND THEN** compare membership changes only the compare set

#### Scenario: Filtering does not silently rewrite selection
- **WHEN** the user applies or clears filters
- **THEN** the workspace updates the results pane and map labels
- **AND THEN** it does not silently mutate compare membership or swap the selected apartment unless the selection is no longer renderable

#### Scenario: Location completeness remains separate from map source state
- **WHEN** an apartment lacks coordinates
- **THEN** the workspace shows that apartment as `Not on map yet`
- **AND THEN** the map source label still reflects the current source state such as `Active`, `Filtered view`, `Local preview`, or `No backend snapshot`

### Requirement: The results pane shows dense apartment browse rows
The system SHALL render apartments in a dense results pane using compact browse rows rather than the full comparison matrix.

#### Scenario: Browse rows expose the apartment identity fields
- **WHEN** the workspace renders an apartment row
- **THEN** the row shows the apartment address and workflow status
- **AND THEN** it shows rent, bedrooms/bathrooms, commute summary, and best available score in a compact browse-oriented format

#### Scenario: Secondary row metadata does not compete with primary browse signals
- **WHEN** the workspace renders an apartment row
- **THEN** source/provenance and confidence may appear as secondary metadata
- **AND THEN** the default row does not require those fields to compete visually with address, workflow, rent, bedrooms/bathrooms, commute, and best available score

#### Scenario: Compare intent is expressed through an explicit toggle affordance
- **WHEN** the user adds an apartment to the compare set from the results pane or property sheet
- **THEN** the workspace uses an explicit compare toggle affordance for that action
- **AND THEN** it does not rely on a generic checkbox whose meaning could be confused with batch operations or focused browsing

#### Scenario: Beds and baths appear in browse rows even when partially known
- **WHEN** an apartment has known bedrooms and bathrooms values
- **THEN** the browse row displays those values directly
- **AND THEN** if one or both values are unknown, the row shows an explicit unknown state rather than hiding the field

### Requirement: Quick add supports lightweight apartment capture
The system SHALL support a lightweight quick-add flow for capturing apartments before the full detail form is complete.

#### Scenario: Quick add requires only the address
- **WHEN** a user opens quick add
- **THEN** `address` is required
- **AND THEN** `listingUrl`, `rent`, `bedrooms`, and `bathrooms` are available as optional fields

#### Scenario: Quick add creates a browsable apartment immediately
- **WHEN** the user saves a quick-added apartment with only required or partial fields
- **THEN** the apartment appears immediately in the results pane
- **AND THEN** the user can select, inspect, compare, and later edit that apartment without first completing the full form

#### Scenario: Quick add preserves explicit unknown and pending states
- **WHEN** the user creates an apartment without rent, bedrooms, bathrooms, coordinates, commute, or nearby-place data
- **THEN** the workspace preserves those missing fields as explicit unknown or unavailable states
- **AND THEN** the workspace does not imply that background enrichment has already completed

### Requirement: Property drill-down is read-first with explicit edit mode
The system SHALL use a read-first property sheet as the primary drill-down surface and SHALL separate edit mode from default browse interactions.

#### Scenario: Selecting an apartment opens or updates a read-first property sheet
- **WHEN** the user selects an apartment from the results pane or the map
- **THEN** the workspace shows a property sheet with grouped apartment details
- **AND THEN** that sheet prioritizes overview and decision context before editable form controls

#### Scenario: Edit mode is entered explicitly
- **WHEN** the user wants to modify apartment data
- **THEN** they enter an explicit edit mode from the property sheet
- **AND THEN** selection alone does not drop them into the full edit form

#### Scenario: The property sheet behaves as a docked workspace pane, not a modal trap
- **WHEN** the property sheet is open in the map-first workspace
- **THEN** the user can still navigate between the results pane, map, and property sheet without modal focus trapping
- **AND THEN** keyboard dismissal prioritizes transient overlays and compare mode before closing the property sheet itself

### Requirement: Results, map, and property sheet remain synchronized through shell apartment identity
The system SHALL synchronize results selection, map selection, and property-sheet content through the canonical shell apartment set.

#### Scenario: Selecting a row highlights the matching map pin
- **WHEN** the user selects an apartment row that has coordinates
- **THEN** the matching map pin is highlighted
- **AND THEN** the property sheet updates to the same apartment

#### Scenario: Selecting a pin highlights the matching row
- **WHEN** the user selects a map pin
- **THEN** the matching apartment row becomes selected and scrolls into view when necessary
- **AND THEN** the property sheet updates to that same apartment

#### Scenario: Apartments without coordinates remain visible in the workspace
- **WHEN** an apartment lacks coordinates
- **THEN** it still appears in the results pane and property sheet
- **AND THEN** the workspace explains that the apartment is not yet shown on the map rather than omitting it from the inventory

### Requirement: The sidebar search text field filters results locally
The system SHALL provide a text-based search field in the sidebar that filters the results pane against apartment address, neighborhood, and building name. The search SHALL be local-only (no backend API call) and SHALL apply in addition to all other active filters (bedrooms, cost range, amenities, transit, exclusions).

When the search field is empty, the application SHALL remove the text filter and restore all apartments that match the remaining active filters.

#### Scenario: Typing a neighborhood narrows results
- **WHEN** a user types a neighborhood name (e.g. "Williamsburg") into the sidebar search field
- **THEN** the application filters the results pane to only those apartments whose address, neighborhood, or building name contains the search string

#### Scenario: Clearing the search field restores the full filtered list
- **WHEN** a user has typed text into the search field and then clears it (empty string)
- **THEN** the application removes the text filter and restores all apartments that match the remaining active filters

#### Scenario: Search applies alongside all other filters
- **WHEN** a user has active filters (e.g. 1BR, $3,300–$5,200) and also types a search string
- **THEN** the application intersects the search results with the filter results, showing only apartments that satisfy both

#### Scenario: Search does not affect map-source state labels
- **WHEN** the user applies a text search filter
- **THEN** the map viewport label reflects the filtered view (e.g. "Filtered view") consistently with other filter types

### Requirement: Routes and POIs are contextual overlays
The system SHALL keep route and POI overlays contextual to apartment selection instead of rendering them as always-on global map clutter.

#### Scenario: Map opens in a low-clutter browse state
- **WHEN** the user opens the workspace or clears apartment selection
- **THEN** the map emphasizes apartment pins and basic geography
- **AND THEN** route and POI overlays are absent or minimized by default

#### Scenario: Selecting an apartment reveals its spatial context
- **WHEN** the user selects a specific apartment
- **THEN** the workspace may reveal route and nearby POI context for that apartment
- **AND THEN** those overlays remain attributable to the selected apartment rather than all apartments at once

#### Scenario: POI overlays are scoped to the selected apartment
- **WHEN** an apartment is selected and POI data exists
- **THEN** the map renders POIs only for that selected apartment by default
- **AND THEN** the map does not render POIs for all visible apartments at once

#### Scenario: Map movement does not automatically rewrite the results pane
- **WHEN** the user pans or zooms the map
- **THEN** the canonical results pane remains stable by default
- **AND THEN** any viewport-scoped search behavior is exposed through an explicit affordance rather than automatic list rewrites

### Requirement: The property sheet includes a nearby-places table for the selected apartment
The system SHALL provide a compact nearby-places table inside the selected apartment's `Location` section.

#### Scenario: Nearby-places table shows essential local context first
- **WHEN** the property sheet renders nearby places for the selected apartment
- **THEN** it shows a compact list or table of nearby places for that apartment
- **AND THEN** `grocery`, `pharmacy`, and `subway` entries appear by default before secondary categories

#### Scenario: Nearby-place rows use the raw POI contract in v1
- **WHEN** the workspace renders a nearby-place row
- **THEN** the row is backed by the existing raw POI shape for category, name, coordinates, and distance
- **AND THEN** the workspace does not require ratings, review counts, or routed walking minutes for that row in the first version

#### Scenario: Raw nearby-place rows do not imply routed walk-time precision
- **WHEN** the workspace displays a nearby-place row backed only by raw POI distance
- **THEN** the row uses distance-based or generic nearby-place wording
- **AND THEN** it does not label that row as a routed walking-time fact

#### Scenario: Nearby-place rows can highlight the map and hand off externally
- **WHEN** the user interacts with a nearby-place row in the property sheet
- **THEN** the row exposes `Show on map` and `Open in Google Maps` actions
- **AND THEN** `Show on map` highlights or centers the selected POI on the map without changing the selected apartment

#### Scenario: Nearby places do not become a global workspace pane
- **WHEN** the user browses apartments in the map-first workspace
- **THEN** nearby places are presented as part of the selected apartment's property sheet
- **AND THEN** the workspace does not add a separate persistent POI pane or global POI table for all apartments

### Requirement: Compare workflow remains explicit and familiar
The system SHALL preserve side-by-side comparison as a separate workflow that users can enter explicitly from the browse shell without folding it into the property-sheet slide-over.

#### Scenario: Compare can be entered from selected apartments
- **WHEN** the user selects a small set of apartments and activates `Compare selected`
- **THEN** the workspace opens the existing compare surface for that set
- **AND THEN** the browse/property-sheet slide-over remains a separate concern

#### Scenario: Compare selection does not replace browse selection
- **WHEN** the user adds or removes apartments from the compare set before entering compare
- **THEN** that action does not replace the currently selected apartment
- **AND THEN** browse context remains intact until compare is explicitly opened

#### Scenario: Compare surface stays close to the current workflow
- **WHEN** compare is active
- **THEN** it uses the current compare interaction pattern instead of introducing a new compare-specific redesign in this change
- **AND THEN** the map remains visible when the compare surface is shown

#### Scenario: Compare can still start with a curated subset
- **WHEN** compare opens
- **THEN** it may start with a curated subset of the most decision-relevant rows
- **AND THEN** the user can expand as needed without changing browse selection
