## ADDED Requirements

### Requirement: TypeScript types SHALL be generated from Go models

The system SHALL provide an automated mechanism to generate `frontend-v2/src/types/index.ts` from `backend/internal/models/models.go` using `tygo`. The generated output SHALL produce TypeScript interfaces that match the existing manual definitions' shape.

#### Scenario: Generated types match existing manual definitions

- **WHEN** `make generate-types` is run against the current codebase
- **THEN** the generated `types/index.ts` produces zero TypeScript type errors (`npx tsc --noEmit`)
- **AND** all existing `import type { ... } from "@/types"` references compile without change

#### Scenario: Go field addition propagates to TypeScript

- **WHEN** a new field is added to a Go struct in `models.go` with a `json:"fieldName"` tag
- **THEN** running `make generate-types` adds the corresponding TypeScript property

#### Scenario: Generated types include all Go fields including payload storage

- **WHEN** `make generate-types` is run
- **THEN** the generated TypeScript interfaces include all Go struct fields regardless of `json:"-"` tags
- **AND** existing mock/test data that constructs full `Apartment` objects with payload fields continues to compile

### Requirement: UI-only types SHALL be preserved separately

The system SHALL preserve TypeScript types that have no Go counterpart (e.g., `ApartmentInput`, `BedroomFilter`, `SortFilter`, `APIEnvelope`) in a separate file that imports from the generated types.

#### Scenario: UI-only types compile after regeneration

- **WHEN** `make generate-types` regenerates `types/index.ts`
- **THEN** UI-only types in `types/ui.ts` continue to compile
- **AND** existing imports are updated to reference the new file location
