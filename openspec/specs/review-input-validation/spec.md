# review-input-validation Specification

## Purpose
TBD - created by archiving change fix-backend-spec-gaps. Update Purpose after archive.
## Requirements
### Requirement: Review rating inputs SHALL be validated to the 1–5 range

The system SHALL validate that each review rating field (
`layoutSpaceRating`, `buildingCommonRating`, `streetNoiseRating`,
`valueAfterSeeingRating`) is within the inclusive range 1–5 when a
non-zero value is provided. A value of 0 is allowed and means "not
rated" (cleared).

If any rating is outside the valid range, the system SHALL reject the
entire review update with a 400 Bad Request response and SHALL include
an error message identifying the out-of-bounds field.

#### Scenario: Valid ratings within 1–5 are accepted

- **WHEN** a user submits a review update with `layoutSpaceRating=3`
  and `buildingCommonRating=5`
- **THEN** the system accepts the update and saves the ratings

#### Scenario: Zero rating means cleared

- **WHEN** a user submits a review update with `layoutSpaceRating=0`
- **THEN** the system accepts the update and treats the rating as not
  set

#### Scenario: Out-of-range rating is rejected with descriptive error

- **WHEN** a user submits a review update with `streetNoiseRating=7`
- **THEN** the system returns a 400 Bad Request response
- **THEN** the error message identifies `streetNoiseRating` as the
  out-of-bounds field
- **THEN** the apartment's review data is not modified

#### Scenario: Negative rating is rejected

- **WHEN** a user submits a review update with `valueAfterSeeingRating=-1`
- **THEN** the system returns a 400 Bad Request response
- **THEN** the apartment's review data is not modified

