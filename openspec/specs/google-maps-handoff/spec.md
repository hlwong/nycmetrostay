# google-maps-handoff Specification

## Purpose

Provide Google Maps handoff actions from the app so users can open apartment locations and commute directions in Google Maps for rich context (ratings, photos, hours, transit directions) that the app does not provide natively.

## Requirements

### Requirement: Apartment context can be opened in Google Maps

The system SHALL let the user hand off an apartment location to Google Maps from existing apartment state.

#### Scenario: Apartment handoff uses coordinates when available
- **WHEN** an apartment has valid latitude and longitude
- **THEN** the `Open in Google Maps` action SHALL open Google Maps targeted to that apartment location

#### Scenario: Apartment handoff falls back to address query
- **WHEN** an apartment does not yet have valid coordinates but does have a saved address
- **THEN** the `Open in Google Maps` action SHALL open Google Maps with an address query for that apartment

### Requirement: Commute directions can be opened in Google Maps

The system SHALL let the user hand off apartment commute context to Google Maps using the configured commute destination.

#### Scenario: Commute handoff uses apartment and configured destination
- **WHEN** an apartment is shown in the shared drawer and the user has configured a commute destination
- **THEN** the `Open commute in Google Maps` action SHALL open Google Maps transit directions from the apartment to that destination

#### Scenario: Commute handoff is unavailable without destination
- **WHEN** no commute destination is configured
- **THEN** the `Open commute in Google Maps` action SHALL be disabled or explained as unavailable

### Requirement: First-version handoff actions are exposed in drawer and map-origin UI

The system SHALL expose Google Maps handoff actions in the shared drawer and in map-origin affordances, while leaving the dense comparison grid unchanged in the first version.

#### Scenario: Drawer exposes both handoff actions
- **WHEN** a user opens an apartment in the shared drawer
- **THEN** the drawer SHALL expose both `Open in Google Maps` and `Open commute in Google Maps`

#### Scenario: Map-origin UI exposes both handoff actions
- **WHEN** a user interacts with a map-origin affordance such as a pin or popover action cluster
- **THEN** that map-origin UI SHALL expose the same Google Maps handoff actions for the current apartment

#### Scenario: Board cells stay free of handoff chrome in the first version
- **WHEN** a user scans the comparison board grid
- **THEN** the first version SHALL NOT add dedicated Google Maps handoff actions directly into board cells

### Requirement: Google Maps handoff is distinct from the in-app renderer

The system SHALL treat Google Maps handoff as an external action rather than as proof that the in-app map renderer uses Google Maps.

#### Scenario: Handoff works without frontend-v2 Google Maps SDK
- **WHEN** the user triggers either Google Maps handoff action
- **THEN** the browser opens an external Google Maps URL built from existing app state
- **AND THEN** the in-app renderer choice remains unchanged
