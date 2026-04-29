## 1. Backend — wrap API responses in envelope

- [ ] 1.1 Wrap `handleListApartments` response in `{ data: items }` in `server.go`
- [ ] 1.2 Wrap `handleGetApartment` response in `{ data: apartment }` in `server.go`
- [ ] 1.3 Rebuild Docker backend (`docker compose up --build -d backend`), verify `curl localhost:8000/api/apartments` returns `{ "data": [...] }`

## 2. Frontend type

- [ ] 2.1 Add `latitude: number | null` and `longitude: number | null` to `Apartment` interface in `types.ts`
- [ ] 2.2 Verify no TypeScript compile errors (`tsc --noEmit`)

## 3. Frontend API parsing

- [ ] 3.1 Confirm `loadApartments()` correctly parses `{ data: Apartment[] }` envelope and passes through latitude/longitude fields

## 4. Demo data

- [ ] 4.1 Add approximate `latitude`/`longitude` values to each entry in `demoApartments` in `data.ts`

## 5. Verify

- [ ] 5.1 Start backend in Docker (`docker compose up -d backend`)
- [ ] 5.2 Start frontend in separate terminal (`cd frontend && npm run dev`) — Vite proxies `/api` to `localhost:8000`
- [ ] 5.3 Confirm apartments load from API (not demo fallback) and coordinates are present in state
- [ ] 5.4 Run Biome lint and Prettier format checks
