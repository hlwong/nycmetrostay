## ADDED Requirements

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

### Requirement: Missing listing data SHALL NOT hard-fail apartment fit by default
When apartment feature data is missing or unknown, the application SHALL NOT treat that missing value as an automatic hard failure by default.

The application MAY show unknown values as incomplete or uncertain.

#### Scenario: Unknown elevator data does not automatically eliminate an apartment
- **WHEN** a user marks elevator as `must have` but the apartment's elevator field is unknown
- **THEN** the application preserves the apartment for comparison and flags the feature as unresolved instead of automatically excluding it

### Requirement: The application SHALL support a configurable POI radius
The application SHALL allow users to configure the radius used for nearby point-of-interest lookup and display.

#### Scenario: Users can widen or narrow nearby context
- **WHEN** a user changes the POI radius setting
- **THEN** the application uses that setting for nearby point-of-interest display context
- **THEN** refreshed nearby point-of-interest results use the configured radius
