# Frontend-v2 Structure Specification

## Purpose

This change refactors frontend-v2 code organization without changing any behavioral requirements. All existing capabilities remain unchanged.
## Requirements
### Requirement: No behavioral requirements SHALL change

This change SHALL consolidate types from `src/types/backend.ts` into `src/types/index.ts`. The `import type { ... } from "@/types/backend"` import path SHALL be removed; all consumers SHALL import from `@/types` instead. All user-facing behavior, API contracts (except field name changes tracked in other deltas), and scoring logic remain identical.

#### Scenario: All existing endpoints continue to work unchanged

- **WHEN** a user interacts with the frontend-v2 after the type consolidation
- **THEN** all existing behaviors (add, edit, refresh, review, filter, sort) work identically

### Requirement: Types SHALL be unified in a single file
All TypeScript type definitions for the application SHALL reside in `src/types/index.ts`. The separate `src/types/backend.ts` file SHALL be deleted after migration.

#### Scenario: Single type import path
- **WHEN** any component imports types
- **THEN** it imports from `@/types` only
- **THEN** the file `src/types/backend.ts` does not exist

