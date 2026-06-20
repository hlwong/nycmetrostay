## Context

The project has parallel type definitions in two languages:

- **Go**: `backend/internal/models/models.go` — structs with `json:"..."` tags
- **TypeScript**: `frontend-v2/src/types/index.ts` — interfaces with matching shapes

Currently these are manually synced. `tygo` reads Go structs and their JSON tags to generate TypeScript interfaces.

## Goals / Non-Goals

**Goals:**

- Automated generation of TypeScript types from Go models
- `make generate-types` produces a complete `types/index.ts`
- Generated types are a drop-in replacement for existing manual definitions
- Generation is reproducible and deterministic

**Non-Goals:**

- No full API client generation (that would require an OpenAPI spec)
- No runtime type validation (e.g., Zod schemas)
- No CI enforcement yet (manual regeneration is acceptable for the current team size)

## Decisions

### 1. Use `tygo` over `oapi-codegen` or manual sync

**Decision**: Use `tygo` — a Go-to-TypeScript struct generator.

**Alternatives considered**:

- **oapi-codegen**: Requires an OpenAPI spec, which this project doesn't have. Too heavy for type-only generation
- **Manual sync checklist**: What we do now. The friction is low but accumulates
- **quicktype**: JSON schema-based, requires an intermediate format

### 2. Config generates all fields, including `json:"-"`

**Decision**: `tygo.yaml` generates all Go struct fields including those tagged `json:"-"`. No exclusion filter.

**Rationale**: The current `types/index.ts` already includes payload fields (`VendorPayloadJSON`, `GeocodePayloadJSON`, etc.) and they are actively used in mock data (`mocks/handlers.ts`, `data/mock-apartments.ts`, `test-utils/mockApartment.ts` — ~96 lines across 4 files). The `json:"-"` tag is a Go serialization concern; TypeScript interfaces don't enforce serialization behavior. Excluding these fields would break the existing mock/test code and produce a non-drop-in replacement.

### 3. Generated file replaces `types/index.ts` in-place

**Decision**: `tygo` output overwrites `types/index.ts` directly. The existing file is committed as-is; after generation, the diff shows any drift.

**Rationale**: No separate `generated/` directory — the types file is the single source of frontend truth. Manual additions (like `ApartmentInput`, `BedroomFilter`, `SortFilter` which don't exist in Go) are preserved in a separate `types/ui.ts` that re-exports as needed.

### 4. `APIResponse<T>` and `APIEnvelope<T>` coexist

**Decision**: `tygo` generates `APIResponse<T>` matching Go's `APIResponse[T any]`. The frontend's local `APIEnvelope<T>` in `api/client.ts` remains unchanged — they're used internally for response unwrapping and don't need to match the generated type name.

**Rationale**: These serve different purposes: `APIResponse` is the wire contract, `APIEnvelope` is an internal helper. No conflict.

## Risks / Trade-offs

- **tygo may not handle Go generics (APIResponse[T any])** → If generation fails for generic types, the manual `APIResponse` definition is kept in `types/ui.ts`. Mitigation: verify generics support before committing to full generation
- **Manual type extensions (UI-only types) need a home** → `ApartmentInput`, `BedroomFilter`, `SortFilter`, `APIEnvelope` don't exist in Go. These live in `types/ui.ts`
- **`RefreshRequest.force` is missing from current TS types** → Generation will add it, fixing existing drift

## Migration Plan

1. Install `tygo` via Go tool directive
2. Create `tygo.yaml` config targeting `backend/internal/models` → `frontend-v2/src/types/index.ts`
3. Run `tygo generate`, compare diff against current `types/index.ts`
4. Move UI-only types to `types/ui.ts`, add re-exports
5. Update mock/test files if generated types differ (e.g., new `force` field)
6. Verify `npx tsc --noEmit` and `npx vitest run` pass
7. Update `Makefile` with `generate-types` target

## Open Questions

- Should generation run in CI or only manually? (Punt — manual for now, add CI if drift becomes a recurring issue)
