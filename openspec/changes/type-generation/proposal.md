## Why

`frontend-v2/src/types/index.ts` (350 lines) manually mirrors `backend/internal/models/models.go` (300 lines). When a Go field changes, the TypeScript side must be manually updated — there's no automation or contract validation. This is low-friction today because the model is stable, but each manual sync is an opportunity for drift.

Add a code generation step using `tygo` (Go struct → TypeScript interface generator) to keep both sides in sync.

## What Changes

- Add `tygo` tool dependency (Go install or go.mod tool directive)
- Create `tygo.yaml` config mapping Go models package → `types/index.ts`
- Add `make generate-types` target (or npm script `generate-types`)
- Regenerate `types/index.ts` from Go models, comparing against existing manual definitions
- Resolve any discrepancies between generated and existing types (e.g., `json:"-"` fields that shouldn't appear in TS)
- Document the generation workflow in `README.md` or `docs/frontend.md`

## Capabilities

### New Capabilities

- `type-generation`: automated TypeScript type generation from Go backend models

### Modified Capabilities

None — no behavior changes. The generated types should be identical to existing manual ones (or corrected where they've drifted).

## Impact

- **types/index.ts**: regenerated (should be ~identical to current)
- **tygo.yaml**: new config file
- **Makefile** or **package.json**: new `generate-types` target
- **go.mod**: new tool dependency (tygo)
- No API change, no behavior change, no database change
