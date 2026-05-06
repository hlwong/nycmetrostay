# apartment-search-preferences Specification (Delta)

## REMOVED Requirements

### Requirement: The application SHALL support configurable numeric apartment preferences
**Reason**: Superseded by `scoring-config-panel` capability. Numeric preferences (budget, square footage, bedrooms, bathrooms) are now configured in the scoring config panel via `GET/PUT /api/scoring`.

**Migration**: Use the scoring config panel (`src/components/scoring-config-panel.tsx`) instead.

### Requirement: The application SHALL support configurable feature importance modes
**Reason**: Superseded by `scoring-config-panel` capability. Feature importance (elevator, laundry, doorman, etc.) is now configured in the scoring config panel.

**Migration**: Use the scoring config panel instead.

### Requirement: Missing listing data SHALL NOT hard-fail apartment fit by default
**Reason**: This is backend scoring-engine behavior, not a frontend requirement. The backend `scoring.Apply()` handles unknown values with `MustHaveUnresolved` state. This requirement is moved to `apartment-search-fit-scoring` or is already handled there.

**Migration**: No frontend migration needed — handled by backend scoring engine.

### Requirement: The application SHALL support a configurable POI radius
**Reason**: Superseded by `scoring-config-panel` capability. POI radius is now configured in the scoring config panel.

**Migration**: Use the scoring config panel instead.

## MODIFIED Requirements

### Requirement: The sidebar search text field filters the apartment list locally
The application SHALL provide a text-based search field in the sidebar that filters the visible apartment list against address, neighborhood, and building name. The search SHALL be local-only (no backend API call) and SHALL apply in addition to all other active filters.

**Reason**: Kept as-is; this requirement is unchanged by the type migration. Only the field names change (`addressInput` instead of `address`).

**Migration**: Update filter to use `addressInput` field.

#### Scenario: Typing a neighborhood narrows results
- **WHEN** a user types a neighborhood name (e.g. "Williamsburg") into the search field
- **THEN** the application filters the apartment list to only those whose address, neighborhood, or building name contains the search string

#### Scenario: Clearing the search field restores the full filtered list
- **WHEN** a user has typed text into the search field and then clears it (empty string)
- **THEN** the application removes the text filter and restores all apartments that match the remaining active filters (bedrooms, cost range, amenities, transit, exclusions)

#### Scenario: Search applies alongside all other filters
- **WHEN** a user has active filters (e.g. 1BR, $3,300–$5,200) and also types a search string
- **THEN** the application intersects the search results with the filter results, showing only apartments that satisfy both

## REMOVED Requirements

### Requirement: The application SHALL support a configurable POI radius
**Reason**: Superseded by `scoring-config-panel` capability. POI radius is now configured in the scoring config panel.

**Migration**: Use the scoring config panel instead.
