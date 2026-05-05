# apartment-search-preferences Specification

## Purpose

The application SHALL support configurable numeric apartment preferences

## Requirements

### Requirement: The application SHALL support configurable numeric apartment preferences
The application SHALL allow users to configure numeric apartment preferences for:
- budget range
- square footage
- bedrooms
- bathrooms

The application SHALL support a minimum acceptable or range-based preference and SHOULD support an ideal target where relevant.

#### Scenario: Users define acceptable and ideal apartment size criteria
- **WHEN** a user configures apartment preferences
- **THEN** the application allows the user to set budget, size, bed, and bath preferences that can be used for scoring and comparison

## Requirements

### Requirement: The application SHALL support configurable feature importance modes
The application SHALL allow users to configure apartment feature preferences for:
- elevator
- washer or dryer
- doorman
- live-in super
- dishwasher

Each supported feature SHALL allow at least these importance modes:
- `must have`
- `nice to have`
- `don't care`

Laundry preferences SHOULD support a distinction between in-unit preference and building-level acceptability.

#### Scenario: A feature can be marked as required or optional
- **WHEN** a user configures elevator as `must have` and dishwasher as `nice to have`
- **THEN** the application stores those preferences and uses them differently when scoring apartment fit

## Requirements

### Requirement: Missing listing data SHALL NOT hard-fail apartment fit by default
When apartment feature data is missing or unknown, the application SHALL NOT treat that missing value as an automatic hard failure by default.

The application MAY show unknown values as incomplete or uncertain.

#### Scenario: Unknown elevator data does not automatically eliminate an apartment
- **WHEN** a user marks elevator as `must have` but the apartment's elevator field is unknown
- **THEN** the application preserves the apartment for comparison and flags the feature as unresolved instead of automatically excluding it

## Requirements

### Requirement: The sidebar search text field filters the apartment list locally
The application SHALL provide a text-based search field in the sidebar that filters the visible apartment list against address, neighborhood, and building name. The search SHALL be local-only (no backend API call) and SHALL apply in addition to all other active filters.

#### Scenario: Typing a neighborhood narrows results
- **WHEN** a user types a neighborhood name (e.g. "Williamsburg") into the search field
- **THEN** the application filters the apartment list to only those whose address, neighborhood, or building name contains the search string

#### Scenario: Clearing the search field restores the full filtered list
- **WHEN** a user has typed text into the search field and then clears it (empty string)
- **THEN** the application removes the text filter and restores all apartments that match the remaining active filters (bedrooms, cost range, amenities, transit, exclusions)

#### Scenario: Search applies alongside all other filters
- **WHEN** a user has active filters (e.g. 1BR, $3,300–$5,200) and also types a search string
- **THEN** the application intersects the search results with the filter results, showing only apartments that satisfy both

## Requirements

### Requirement: The application SHALL support a configurable POI radius
The application SHALL allow users to configure the radius used for nearby point-of-interest lookup and display.

#### Scenario: Users can widen or narrow nearby context
- **WHEN** a user changes the POI radius setting
- **THEN** the application uses that setting for nearby point-of-interest display context
- **THEN** refreshed nearby point-of-interest results use the configured radius
