# shared-formatting-utilities Specification

## Purpose

Centralize formatting functions and POI display constants that are currently duplicated across 5+ components into shared `src/lib/` modules.

## ADDED Requirements

### Requirement: Shared formatting functions SHALL be available from a single module

The project SHALL provide `src/lib/formatting.ts` exporting `formatRent`, `formatBedrooms`, and `extractBorough`. All components SHALL import these from the shared module rather than defining file-local duplicates.

#### Scenario: formatRent is available

- **WHEN** any component imports `formatRent` from `@/lib/formatting`
- **THEN** the function formats a number as USD currency with zero decimal places
- **THEN** the output matches the existing file-local implementations (e.g., `$3,500`, `$0`)

#### Scenario: formatBedrooms is available

- **WHEN** any component imports `formatBedrooms` from `@/lib/formatting`
- **THEN** the function returns "Studio" for 0 bedrooms, "1BR" for 1, "NBR" for N≥2 (e.g., "2BR", "3BR")

#### Scenario: extractBorough is available

- **WHEN** any component imports `extractBorough` from `@/lib/formatting`
- **THEN** the function extracts a borough name from a normalized address string (e.g., "Manhattan", "Brooklyn")
- **THEN** returns empty string if no borough is found

### Requirement: Shared POI constants SHALL be available from a single module

The project SHALL provide `src/lib/poi-constants.ts` exporting `POI_COLORS`, `CATEGORY_LABELS`, `POI_ICONS`, and `getPOIColor`. All components SHALL import these from the shared module rather than defining file-local duplicates.

#### Scenario: POI_COLORS is available

- **WHEN** any component imports `POI_COLORS` from `@/lib/poi-constants`
- **THEN** it returns a `Record<string, string>` mapping POI types to hex color codes
- **THEN** the mapping matches the existing definition in `MapViewport.tsx`

#### Scenario: getPOIColor is available

- **WHEN** any component imports `getPOIColor` from `@/lib/poi-constants`
- **THEN** calling `getPOIColor("pharmacy")` returns a cyan color
- **THEN** calling `getPOIColor("park")` returns a green color
- **THEN** calling with an unknown type returns a default color

### Requirement: Existing components SHALL NOT define duplicate formatting functions

After extraction, no component SHALL define its own `formatRent`, `formatBedrooms`, `extractBorough`, `POI_COLORS`, `CATEGORY_LABELS`, `POI_ICONS`, or `getPOIColor` functions. All uses SHALL import from the shared modules.

#### Scenario: No formatting duplicates remain

- **WHEN** a text search for `function formatRent` is run across `src/`
- **THEN** only the definition in `src/lib/formatting.ts` SHALL be found
- **AND** no file-local definitions SHALL exist in any component file

#### Scenario: No POI constant duplicates remain

- **WHEN** a text search for `const POI_COLORS` is run across `src/`
- **THEN** only the definition in `src/lib/poi-constants.ts` SHALL be found
