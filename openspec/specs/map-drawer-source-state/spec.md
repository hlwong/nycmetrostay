# map-drawer-source-state Specification

## Purpose

Shared apartment drawer shows explicit source/provenance state

## Requirements

### Requirement: Shared apartment drawer shows explicit source/provenance state
The system SHALL display an explicit source/provenance indicator in the shared apartment drawer that tells the user whether the current apartment data came from live backend data, a cached browser snapshot, or demo fallback.

#### Scenario: Drawer opened from live backend data
- **WHEN** the user opens the apartment drawer and the current apartment data came from a live backend response
- **THEN** the drawer shows that the apartment data source is live backend data

#### Scenario: Drawer opened from cached browser snapshot data
- **WHEN** the user opens the apartment drawer from the Map tab and the current apartment data came from a cached browser snapshot
- **THEN** the drawer shows that the apartment data source is cached browser snapshot data

#### Scenario: Drawer opened from demo fallback data
- **WHEN** the user opens the apartment drawer and the current apartment data came from demo fallback data
- **THEN** the drawer shows that the apartment data source is demo fallback data

## Requirements

### Requirement: Map-originated drawer shows freshness and refresh chrome
The system SHALL display map-specific freshness and refresh controls when the shared apartment drawer is opened from the Map tab.

#### Scenario: Map-opened drawer shows freshness strip and refresh button
- **WHEN** the user opens the apartment drawer from the Map tab
- **THEN** the drawer shows a freshness strip at the top
- **THEN** the drawer shows a refresh button for the map data

#### Scenario: Board-opened drawer omits map-specific chrome
- **WHEN** the user opens the apartment drawer from the Board tab
- **THEN** the drawer does not show the map-specific freshness strip
- **THEN** the drawer does not show the map-specific refresh button

#### Scenario: Refresh from the drawer reuses the shared map refresh action
- **WHEN** the user clicks the refresh button in a map-opened drawer
- **THEN** the shell invokes the same map refresh action used by the Map tab
- **THEN** the drawer updates the displayed source/provenance state after the refresh completes

## Requirements

### Requirement: Drawer provenance display does not change apartment content
The system SHALL keep the source/provenance display informational only and SHALL NOT change apartment fields, scoring, or map rendering when the displayed source changes.

#### Scenario: Provenance label changes without altering apartment data
- **WHEN** the drawer source/provenance indicator changes from cached browser snapshot data to live backend data
- **THEN** the apartment's displayed fields remain the same
- **THEN** the apartment's scoring values remain the same
- **THEN** the map rendering remains the same
