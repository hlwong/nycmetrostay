## ADDED Requirements

### Requirement: Manual review inputs SHALL be persisted to the backend database
When a user saves review ratings, workflow status, tags, or notes from the apartment drawer, the application SHALL send them to `PATCH /api/apartments/{id}/review` and persist them in the database.

The review endpoint SHALL accept these fields:
- `layoutSpaceRating`, `buildingCommonRating`, `streetNoiseRating`, `valueAfterSeeingRating`: integers 1-5 (or 0 for "not rated")
- `workflowStatus`: one of `"new"`, `"maybe"`, `"toured"`, `"shortlist"`, `"rejected"`
- `positiveTags`, `warningTags`: string arrays
- `shortNote`, `detailedNote`: strings

After a successful review update, the application SHALL recompute and return updated scores (`reviewAdjustment`, `finalDecisionScore`) from the backend.

#### Scenario: Review ratings persist across page reloads
- **WHEN** a user sets layout rating to 4, building rating to 3, street rating to 5, value rating to 4
- **THEN** those ratings are stored in the database and survive a full page reload

#### Scenario: Workflow status updates persist
- **WHEN** a user changes workflow status from "new" to "toured"
- **THEN** the new status is stored and survives a full page reload

#### Scenario: Tags and notes persist
- **WHEN** a user adds positive tags, warning tags, and short/detailed notes
- **THEN** all annotation fields are stored in the database

#### Scenario: Review update triggers re-scoring
- **WHEN** a user saves review ratings that change from zero to non-zero values
- **THEN** the backend computes `reviewAdjustment` (non-null) and `finalDecisionScore` based on the new ratings

### Requirement: Review save SHALL handle API failures gracefully
When `PATCH /api/apartments/{id}/review` fails, the application SHALL persist review state locally and return source `'demo'`, consistent with existing api/demo fallback patterns.

#### Scenario: Network error during review save
- **WHEN** `saveReview()` is called and the network request throws an error
- **THEN** the review fields are saved to localStorage fallback storage
- **THEN** `saveReview` returns `{ source: 'demo' }`

### Requirement: Review-specific save SHALL NOT overwrite unrelated apartment fields
The review endpoint PATCH request SHALL only include fields that were changed in the review context (ratings, workflow status, tags, notes). Basic info fields (rent, bedrooms, bathrooms, square feet, features) should continue to be handled by the existing `PATCH /api/apartments/{id}` flow.

#### Scenario: Saving review data does not clear address or feature fields
- **WHEN** a user saves only review ratings and workflow status
- **THEN** the apartment's address, rent, bedrooms, bathrooms, square feet, and feature values remain unchanged in the database
