## 1. Setup

- [ ] 1.1 Install `tygo` via Go tool directive in `go.mod` (`go install github.com/gzuidhof/tygo@latest` or equivalent)
- [ ] 1.2 Create `tygo.yaml` config targeting `backend/internal/models` package → output to `frontend-v2/src/types/index.ts`
- [ ] 1.3 Configure `tygo.yaml` to generate all fields (no `json:"-"` exclusion — payload fields are used in mock/test data)

## 2. Generate and diff

- [ ] 2.1 Run `tygo generate` and inspect the generated `types/index.ts`
- [ ] 2.2 Diff generated output against existing manual `types/index.ts` — resolve discrepancies. Expected drift fixes: `RefreshRequest.force` field (missing in current TS types), generics (if tygo handles `APIResponse[T any]`)
- [ ] 2.3 Update mock/test files if generated types differ from existing manual definitions
- [ ] 2.4 Verify `npx tsc --noEmit` passes with generated types
- [ ] 2.5 Verify `npx vitest run` passes (mock data constructs full Apartment objects)

## 3. Separate UI-only types

- [ ] 3.1 Create `frontend-v2/src/types/ui.ts` for UI-only types (`ApartmentInput`, `BedroomFilter`, `SortFilter`, `APIEnvelope`)
- [ ] 3.2 Move UI-only types from `types/index.ts` to `types/ui.ts`
- [ ] 3.3 Update imports across the frontend
- [ ] 3.4 Verify `npx tsc --noEmit` passes with the split

## 4. Add generation target

- [ ] 4.1 Add `generate-types` target to `Makefile` (or `package.json` scripts)
- [ ] 4.2 Document the workflow in the appropriate docs file
- [ ] 4.3 Run `npm run build` — verify full build passes

## 5. Verification

- [ ] 5.1 `make generate-types` produces identical output on repeated runs (deterministic)
- [ ] 5.2 `npx tsc --noEmit` — no errors
- [ ] 5.3 `npx vitest run` — all tests pass
- [ ] 5.4 All existing imports from `@/types` compile without change
