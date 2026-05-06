# batch-refresh-visible Specification

## Purpose

Enable refreshing all currently visible apartments in one action without
requiring manual checkbox selection. Complements the existing "Refresh selected"
button by operating on the filtered/sorted view rather than explicit selection.
## Requirements
### Requirement: The application SHALL support batch refresh of all visible apartments

The comparison workbench SHALL provide a "Refresh all visible" button that
triggers on-demand refresh for every apartment currently displayed in the
filtered/sorted view, without requiring manual checkbox selection. The refresh
action SHALL call `refreshBatch(visibleIds, selectedDomains)` from the typed
API client.

The visible-refresh action SHALL use the same domain selections (vendor,
geocode, commute, subway, POI) configured by the user in the refresh domains
control group. Unselected apartments (hidden by filters) SHALL not be refreshed.

This complements the existing "Refresh selected ({count})" button which
operates on explicitly checkbox-selected apartments regardless of filter state.

#### Scenario: User refreshes all visible apartments without selecting checkboxes

- **WHEN** a user clicks the "Refresh all visible" button in the controls panel
- **THEN** the application calls `refreshBatch(sortedAndFilteredApartmentIds, selectedDomains)`
- **THEN** unselected (hidden by filters) apartments are not affected

#### Scenario: Refresh all visible respects domain selections

- **WHEN** only "commute" and "subway" domains are enabled in the refresh
  control group, and user clicks "Refresh all visible"
- **THEN** `refreshBatch` is called with only `["commute", "subway"]` domains

#### Scenario: Refresh all visible shows confirmation message

- **WHEN** a batch refresh for visible apartments completes successfully
- **THEN** the application displays a flash message indicating how many
  apartments were refreshed (e.g., "Refresh requested for 5 apartments.")

### Requirement: Single apartment refresh SHALL be available per row
Each apartment row in the data table SHALL include a refresh action that calls `refreshApartment(id, selectedDomains)` for that single apartment.

#### Scenario: Per-row refresh button
- **WHEN** a user clicks the refresh icon on an apartment row
- **THEN** `refreshApartment(id, ["vendor", "geocode", "commute", "subway", "poi"])` is called
- **THEN** a loading spinner appears on that row until the refreshed apartment data is returned
- **THEN** the row updates with the fresh apartment data

