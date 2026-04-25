# batch-refresh-visible Specification

## Purpose

Enable refreshing all currently visible apartments in one action without
requiring manual checkbox selection. Complements the existing "Refresh selected"
button by operating on the filtered/sorted view rather than explicit selection.

## Requirements

### Requirement: The application SHALL support batch refresh of all visible apartments

The comparison workbench SHALL provide a "Refresh all visible" button that
triggers on-demand refresh for every apartment currently displayed in the
filtered/sorted view, without requiring manual checkbox selection.

The visible-refresh action SHALL use the same domain selections (vendor,
geocode, commute, subway, POI) configured by the user in the refresh domains
control group. Unselected apartments (hidden by filters) SHALL not be refreshed.

This complements the existing "Refresh selected ({count})" button which
operates on explicitly checkbox-selected apartments regardless of filter state.

#### Scenario: User refreshes all visible apartments without selecting checkboxes

- **WHEN** a user clicks the "Refresh all visible" button in the controls panel
- **THEN** the application sends a batch refresh request for all IDs in
  `sortedAndFilteredApartments` using the currently configured domains
- **THEN** unselected (hidden by filters) apartments are not affected

#### Scenario: Refresh all visible respects domain selections

- **WHEN** only "commute" and "subway" domains are enabled in the refresh
  control group, and user clicks "Refresh all visible"
- **THEN** each visible apartment is refreshed with only commute and subway
  domains (vendor, geocode, POI remain unchanged)

#### Scenario: Refresh all visible shows confirmation message

- **WHEN** a batch refresh for visible apartments completes successfully
- **THEN** the application displays a flash message indicating how many
  apartments were refreshed (e.g., "Refresh requested for 5 apartments.")
