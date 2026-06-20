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

### 2. Config filters out `json:"-"` fields

**Decision**: `tygo.yaml` includes a filter to exclude Go fields tagged `json:"-"` from TypeScript output. This matches the current `index.ts` behavior where internal payload fields (`VendorPayloadJSON`, etc.) are not exposed.

**Rationale**: Go fields like `VendorPayloadJSON string \`json:"-"\`` are internal storage — they shouldn't appear in the frontend type definitions.

### 3. Generated file replaces `types/index.ts` in-place

**Decision**: `tygo` output overwrites `types/index.ts` directly. The existing file is committed as-is; after generation, the diff shows any drift.

**Rationale**: No separate `generated/` directory — the types file is the single source of frontend truth. Manual additions (like `ApartmentInput`, `BedroomFilter`, `SortFilter` which don't exist in Go) are preserved either by adding them to a separate `types/ui.ts` or by configuring tygo to append to a generated base.

## Risks / Trade-offs

- **tygo may not handle all Go type patterns used in models.go** → If generation produces incorrect types, manual post-processing may be needed. Mitigation: diff the generated output against the existing file
- **Manual type extensions (UI-only types) need a home** → `ApartmentInput`, `BedroomFilter`, `SortFilter`, `APIEnvelope` don't exist in Go. These can live in a separate `types/ui.ts` that imports from the generated `types/index.ts`

## Migration Plan

1. Install `tygo` via `go install` or `go.mod` tool directive
2. Create `tygo.yaml` config targeting `backend/internal/models` → `frontend-v2/src/types/index.ts`
3. Run `tygo generate`, compare diff against current `types/index.ts`
4. Move UI-only types to `types/ui.ts`, add re-exports as needed
5. Update `Makefile` with `generate-types` target
6. Verify `npx tsc --noEmit` passes

## Open Questions

- Should generation run in CI or only manually? (Punt — manual for now, add CI if drift becomes a recurring issue)
