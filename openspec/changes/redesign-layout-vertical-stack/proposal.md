## Why

The current layout uses a horizontal DataTable | MapViewport split with inline sidebar filters and scoring config. This creates UX confusion (scoring section unclear purpose), poor space utilization on most viewports, and makes the app feel cluttered. A vertical stack layout with collapsible icon sidebar and popover panels would better match modern dashboard patterns (shadcn dashboard-01) while keeping all data accessible.

## What Changes

- **Layout restructure**: MapViewport moves above DataTable in a vertically resizable split (ResizablePanelGroup `orientation="vertical"`), replacing the current horizontal side-by-side arrangement. Default split: 60% map / 40% table.
- **Sidebar redesign**: Replace full-height inline sidebar with collapsible icon-mode sidebar (shadcn sidebar-07 pattern) using `collapsible="icon"`. Sidebar shows only two entries: Filters and Scoring, each with an icon
- **Popover panels**: Clicking "Filters" or "Scoring" in the sidebar opens a Radix Popover containing all filter/scoring controls. This removes inline clutter while keeping content accessible on demand
- **Map enhanced with shadcn-map controls**:
  - **Search control** (`MapSearchControl`): Autocomplete search for addresses/places on the map, integrated via Shadcn Place Autocomplete under the hood. User selects a place → map pans/zooms to location and shows marker.
  - **Layers control** (`MapLayers` + `MapLayerGroup` + `MapLayersControl`): Toggle visibility of POI types (restaurants, groceries, transit, parks, etc.) via dropdown UI. Each POI category wrapped in its own `MapLayerGroup`. Default: all active categories selected.
  - **Custom control container** (`MapControlContainer`): Legend/refined legend styled as a floating card with border + shadow + padding (following shadcn-map custom-control-container example). Prevents click/scroll event propagation to map. Better typography and status indicators for POI counts per category.
- **SummaryBar integration**: SummaryBar remains at top of main area (unchanged). Compare button stays in SiteHeader
- **DataTable preserved**: DataTable component keeps its current functionality, columns, sorting, pagination — only container placement changes

## Capabilities

### New Capabilities
- `vertical-split-layout`: MapViewport and DataTable arranged vertically with resizable handle between them; ResizablePanelGroup orientation="vertical" with default size split 60% map / 40% table (defaultSize="60%", "40%"); handles drag-resize within min/max bounds (min 30%, max 75% for map)
- `icon-sidebar-navigation`: Collapsible sidebar using shadcn sidebar-07 pattern (`collapsible="icon"`), showing only Filters and Scoring entries with icons; expands to full width on hover/focus in icon mode
- `popover-filter-panel`: Radix UI Popover containing all filter controls (search, bedrooms toggle, cost slider, amenities/transit/exclusions accordions); triggered by sidebar Filters entry button
- `popover-scoring-panel`: Radix UI Popover containing ScoringConfigPanel content (budget, bedrooms/bathrooms min-max, sqft, feature importance dropdowns, POI radius, commute destination/arrive-by); triggered by sidebar Scoring entry button
- `map-search-control`: MapSearchControl integrated on map for autocomplete place/address search; uses Shadcn Place Autocomplete under the hood; on-select pans/zooms/adds marker to selected location
- `map-layers-control`: MapLayers + MapLayerGroup + MapLayersControl for toggling POI category visibility (restaurants, groceries, transit, parks, etc.); each category is a separate layer group with checkbox in dropdown UI
- `map-custom-control-container`: Legend styled as floating card inside MapControlContainer; border + shadow + padding; better typography and status indicators for POI counts per category; click/scroll isolation from map interactions

### Modified Capabilities
- Existing capabilities (`apartment-filters`, `scoring-config`, `table-map-split`) have their implementation modified but requirements unchanged — filters still work the same way, scoring still calculates the same scores, map and table still display the same data

## Impact

- **Affected code**: App.tsx (major layout restructure), app-sidebar.tsx (complete rewrite to icon navigation pattern), ScoringConfigPanel.tsx (extract content for popover), new FilterPopover.tsx component, MapViewport.tsx (container wrapper + shadcn-map integration), POI rendering components (refactor to use MapLayerGroup per category)
- **Dependencies**: No new external dependencies — uses existing `@shadcn/popover`, `@shadcn/resizable` components already in the project. Uses lucide-react icons (already a dependency). Requires shadcn-map library for map controls (MapSearchControl, MapLayersControl, MapLayerGroup, MapControlContainer, etc.)
- **Breaking changes**: None to API or data model; only UI layout changes
