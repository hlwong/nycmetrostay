## 1. Backend source inference (Docker rebuild required)

- [x] 1.1 Add a deterministic URL matcher for recognized listing providers in `backend/internal/app/` or a small backend helper module, covering at least StreetEasy, Zillow, and RentHop.
- [x] 1.2 Canonicalize `sourceName` and `sourceListingId` from `listingUrl` during apartment create/update in `backend/internal/app/server.go` before persistence.
- [x] 1.3 Add backend tests in `backend/internal/app/server_test.go` for recognized URLs, unrecognized URLs, and recomputation when the listing URL changes.

## 2. Frontend-v2 source display (Frontend-v2 hot reload)

- [x] 2.1 Ensure the apartment save flow in `frontend-v2/src/hooks/useApartments.ts` consumes the backend-returned source fields after create/update.
- [x] 2.2 Update the board and drawer source presentation in `frontend-v2/src/components/comparison/CellRenderers.tsx` and `frontend-v2/src/components/ApartmentDrawer.tsx` so inferred provider identity is visible wherever source metadata is shown.
- [x] 2.3 Add or update frontend-v2 tests in `frontend-v2/src/App.test.tsx` and any affected component tests to cover recognized and unrecognized listing URLs.

## 3. Verification (Docker rebuild + frontend-v2 hot reload)

- [x] 3.1 Run frontend-v2 type checking and targeted Vitest coverage in `frontend-v2/` for the changed save/display flow.
- [x] 3.2 Rebuild the backend with `docker compose up --build -d backend` and smoke test adding or editing a StreetEasy URL.
- [x] 3.3 Confirm the saved apartment keeps the raw `listingUrl`, shows inferred source identity, and still requires geocode before appearing on the map.
