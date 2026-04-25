# workbench-visibility Specification

## Purpose

Improve workbench transparency by displaying commute scenario context inline,
visually distinguishing scoring-critical POIs from context-only categories,
and showing current preference values at a glance.

## Requirements

### Requirement: The workbench SHALL display the active commute scenario context

The comparison workbench SHALL show the configured commute destination and
arrive-by time on a dedicated "Commute scenario" row alongside other apartment
facts.

The commute scenario row SHALL display:

- destination address (or a truncated version for readability)
- arrive-by time in `HH:MM AM/PM` format using the user's configured hour and
  minute values

This allows users to verify which commute assumption underpins each
apartment's score without switching to the preferences panel.

#### Scenario: Commute scenario row shows destination and time

- **WHEN** a user views the comparison workbench with commute data loaded for
  an apartment
- **THEN** a "Commute scenario" row displays the configured destination address
  and arrive-by time (e.g., "123 Main St · Arrive 9:00 AM")

#### Scenario: Commute scenario shows "Not set" when no commute data exists

- **WHEN** an apartment has no commute payload (routing not yet performed or
  failed)
- **THEN** the commute scenario row displays "Not configured" rather than
  showing stale preferences data

### Requirement: The workbench SHALL distinguish scoring from context-only POI categories

The collapsed POI context section SHALL visually separate grocery and pharmacy
entries (which directly affect Location Fit scoring) from context-only
categories such as parks, restaurants, gyms, museums, bookstores, tennis,
libraries, airports, bodegas, and other shopping.

Scoring-critical categories (grocery, pharmacy) SHALL be displayed without
special styling. Context-only categories SHALL be visually distinguished — for
example, rendered in a muted color or with an explicit "context" label — so
users understand these do not influence fit scores.

#### Scenario: Scoring-critical POIs are shown prominently

- **WHEN** a user expands the collapsed POI context section for an apartment
- **THEN** grocery and pharmacy entries appear alongside other category counts
  without visual distinction from scoring logic

#### Scenario: Context-only POIs are visually muted

- **WHEN** a user expands the collapsed POI context section for an apartment
- **THEN** bodega, shopping, parks, restaurants, gyms, museums, bookstores,
  tennis, libraries, and airport entries appear in a muted style or with a
  "context" indicator

### Requirement: The preferences panel SHALL display current arrive-by values

The preferences configuration panel SHALL show the user's configured commute
arrive-by hour and minute as visible labels (not just input fields), so users
can see their current settings at a glance before making changes.

#### Scenario: Preferences panel shows current arrive-by time

- **WHEN** a user opens the preferences section in the controls panel
- **THEN** the arrive-by hour and minute inputs display the currently saved
  values with clear labels (e.g., "Arrive 9:00 AM")
