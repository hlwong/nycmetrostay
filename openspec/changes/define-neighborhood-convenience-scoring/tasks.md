## 1. Intake And Data Model

- [x] 1.1 Define the normalized apartment record for source metadata, apartment facts, computed fit results, annotations, and workflow state
- [x] 1.2 Implement address-first apartment creation with optional listing URL provenance
- [x] 1.3 Implement optional enrichment review so user-confirmed facts override imported values without losing provenance
- [x] 1.4 Implement explicit single-apartment refresh controls for enrichment and derived lookup data
- [x] 1.5 Implement the minimal v1 persistence model with current resolved values, cached result blobs, raw vendor payload, and per-domain refresh timestamps only

## 2. Preference Model And Scoring

- [x] 2.1 Implement configurable apartment preferences for price, square footage, bedrooms, bathrooms, and feature importance modes
- [x] 2.2 Implement the formal `Search Fit Score` with `Location Fit` and `Apartment Spec Fit`
- [x] 2.3 Implement nearest-subway walking results and the scored 10-minute subway threshold
- [x] 2.4 Implement POI lookup and display for the supported categories while keeping context-only categories out of the primary score drivers
- [x] 2.5 Implement `Review Adjustment` and `Final Decision Score` using the weighted post-tour review model

## 3. External Data Strategy

- [x] 3.1 Integrate one configurable listing-enrichment source for apartment fact lookup
- [x] 3.2 Integrate geocoding, routing, and transit inputs needed for commute, subway, and essentials scoring
- [x] 3.3 Cache enrichment, geocoding, POI, subway, and commute results and refresh them only on explicit user action or source-input change

## 4. Comparison Workbench

- [x] 4.1 Implement the side-by-side apartment comparison workbench for facts, scores, POI context, and annotations
- [x] 4.2 Implement workflow states, notes, tags, warnings, and post-tour review inputs
- [x] 4.3 Implement comparison-oriented sorting and filtering for score, price, commute, subway, and workflow state
- [x] 4.4 Implement batch refresh from the comparison workbench for a selected set of apartments
- [x] 4.5 Implement the default board rows, default sort, must-have states, and default filter toggles for rejected and must-have-miss apartments

## 5. Verification

- [x] 5.1 Add tests for preference handling, score composition, and unknown-feature behavior
- [x] 5.2 Add tests for post-tour adjustment math, manual-refresh-only enrichment behavior, and partial scoring confidence behavior
- [x] 5.3 Add UI tests for the comparison workbench, enrichment review flow, apartment editing workflow, confidence display, must-have states, and single/batch refresh actions
