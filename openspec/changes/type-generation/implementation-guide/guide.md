# Implementation Guide: type-generation

**Goal**: Add `tygo`-based automated TypeScript type generation from Go models. Keep payload fields, handle `APIResponse`/`APIEnvelope` coexistence, separate UI-only types.

---

## STEP 1: Install tygo

### Step 1a: Add to go.mod

```bash
cd backend
go get github.com/gzuidhof/tygo@latest
```

Or add to `go.mod` tool directive:

```
tool github.com/gzuidhof/tygo
```

### Step 1b: Verify installation

```bash
tygo --help
```

---

## STEP 2: Create `tygo.yaml`

**File**: NEW — `tygo.yaml` (project root)

```yaml
packages:
    - path: "backend/internal/models"
      output_path: "frontend-v2/src/types/index.ts"
      type_mappings:
          time.Time: "string // ISO 8601"
          float64: "number"
          int64: "number"
      frontmatter: |
          // Auto-generated from backend/internal/models/models.go by tygo.
          // Run `make generate-types` to regenerate.
          // DO NOT EDIT MANUALLY.
      exclude:
          # Keep all fields — including json:"-" payload fields used by mock/test data
```

**Important**: Do NOT add a filter for `json:"-"` fields. The current `types/index.ts` includes payload fields (`vendorPayloadJSON`, `geocodePayloadJSON`, etc.) and they are actively used in `mocks/handlers.ts`, `data/mock-apartments.ts`, `test-utils/mockApartment.ts`, and `utils/google-maps-url.test.ts` (~96 lines across 4 files).

---

## STEP 3: Generate and diff

### Step 3a: Run generation

```bash
tygo generate
```

### Step 3b: Diff against existing types

```bash
diff frontend-v2/src/types/index.ts frontend-v2/src/types/index.ts.bak
```

Expected differences:

- `RefreshRequest.force` field added (currently missing in manual TS types — this is a drift fix)
- Generated enum types (string unions) may differ slightly from manual definitions
- Struct ordering may differ (alphabetical vs. manual ordering)
- `APIResponse<T>` generated from Go — frontend's `api/client.ts` uses local `APIEnvelope<T>`, these coexist

### Step 3c: Resolve compiler errors

If `npx tsc --noEmit` fails:

- Check that all referenced types still exist after generation
- Check that mock/test data still compiles with generated interfaces
- If `tygo` doesn't handle Go generics (`APIResponse[T any]`), manually add that type to `types/ui.ts`

### Step 3d: Update mock/test files

If generated types differ from manual definitions (e.g., new `force` field on `RefreshRequest`), update:

- `frontend-v2/src/api/client.ts` — the refresh functions may need `force` in payload
- `frontend-v2/src/mocks/handlers.ts` — mock request bodies
- `frontend-v2/src/data/mock-apartments.ts` — apartment fixture data
- `frontend-v2/src/test-utils/mockApartment.ts` — test utility
- `frontend-v2/src/utils/google-maps-url.test.ts` — test fixture

**Verify**: `npx tsc --noEmit` passes. `npx vitest run` passes.

---

## STEP 4: Separate UI-only types

### Step 4a: Create `types/ui.ts`

**File**: NEW — `frontend-v2/src/types/ui.ts`

Move these types from `types/index.ts` (they have no Go counterpart):

- `BedroomFilter`
- `SortFilter`
- `ApartmentInput`
- `APIEnvelope` (if not already in `api/client.ts`)

### Step 4b: Update imports

Find all imports of these types across the frontend and update paths:

```typescript
// Was: import type { BedroomFilter } from "@/types"
// Now: import type { BedroomFilter } from "@/types/ui"
```

Or add re-exports in `types/index.ts`:

```typescript
export type { BedroomFilter, SortFilter, ApartmentInput } from "./ui"
```

**Verify**: `npx tsc --noEmit` passes.

---

## STEP 5: Add generation target

### Step 5a: Add to Makefile

```makefile
.PHONY: generate-types
generate-types:
 cd backend && go run github.com/gzuidhof/tygo generate
```

### Step 5b: Verify determinism

```bash
make generate-types
git diff -- frontend-v2/src/types/index.ts  # should be empty after initial generation
```

---

## STEP 6: Verification

```bash
make generate-types
cd frontend-v2
npx tsc --noEmit
npx vitest run
npm run build
```

All must pass.
