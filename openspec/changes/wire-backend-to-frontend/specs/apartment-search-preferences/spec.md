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

### Requirement: The sidebar search text field filters the apartment list locally
**Reason**: Kept as-is; this requirement is unchanged by the type migration. Only the field names change (`addressInput` instead of `address`).

**Migration**: Update filter to use `addressInput` field.

### Requirement: The application SHALL support a configurable POI radius
**Reason**: Superseded by `scoring-config-panel` capability. POI radius is now configured in the scoring config panel.

**Migration**: Use the scoring config panel instead.
