## 1. Fix POI legend overlap

- [x] 1.1 In `MapViewport.tsx`, change POI legend container from `className="absolute bottom-3 left-3 z-20 ..."` to `className="absolute bottom-3 right-3 z-20 ..."`

## 2. Remove stray rent badge

- [x] 2.1 In `AddApartmentSheet.tsx`, remove the `<Badge variant="secondary">{formatRent(apartment.rent)}</Badge>` block from the header area (line ~165-167)

## 3. Remove redundant mode badge from ApartmentEditorForm

- [x] 3.1 In `AddApartmentSheet.tsx`, remove the `<Badge variant="secondary">{mode === "edit" ? "Edit" : "Create"}</Badge>` from line ~384 (title already shows "Edit apartment" / "Add apartment")

## 4. Format, type-check, verify

- [x] 4.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 4.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 4.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 4.4 Verify on `localhost:5173`: POI legend at bottom-right, no overlap with Recenter; both rent badge and mode badge absent from AddApartmentSheet
