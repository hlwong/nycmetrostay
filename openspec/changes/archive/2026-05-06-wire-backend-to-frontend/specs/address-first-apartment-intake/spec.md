# address-first-apartment-intake Specification (Delta)

## MODIFIED Requirements

### Requirement: The application SHALL capture core apartment facts when available
The application SHALL support storing these apartment facts when available:
- `rent` (number)
- `squareFeet` (number)
- `bedrooms` (number)
- `bathrooms` (number)
- `elevator` (FeatureValue: `yes` | `no` | `unknown`)
- `laundry` (LaundryValue: `in_unit` | `in_building` | `none` | `unknown`)
- `doorman` (FeatureValue)
- `liveInSuper` (FeatureValue)
- `dishwasher` (FeatureValue)
- `sourceName` and `sourceListingId` (listing source metadata)

#### Scenario: Apartment facts can come from either import or manual entry
- **WHEN** a user saves an apartment after combining imported and manual facts
- **THEN** the application stores the resolved apartment facts in one normalized apartment record using backend field names
