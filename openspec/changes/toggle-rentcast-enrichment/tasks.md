## 1. Vendor policy

- [x] 1.1 Add backend configuration and handler enforcement so live RentCast fetches can be enabled or disabled explicitly.
- [x] 1.2 Update `backend/internal/integrations/providers.go` and refresh handlers so disabled vendor policy blocks outbound RentCast requests but still allows cached vendor payloads to be read.
- [x] 1.3 Remove `vendor` from implicit empty-domain refresh defaults and board refresh defaults.

## 2. UI gating and copy

- [x] 2.1 Update `frontend-v2/src/App.tsx`, `frontend-v2/src/hooks/useApartments.ts`, and related UI wiring so vendor refresh controls only appear when vendor enrichment is enabled.
- [x] 2.2 Update onboarding/docs copy to describe RentCast as an optional toggleable enrichment path rather than normal baseline setup.

## 3. Confidence and regression coverage

- [x] 3.1 Update vendor-confidence specs/tests to reflect optional vendor policy and cached-payload behavior.
- [x] 3.2 Add backend and frontend-v2 tests proving map flows and default refresh flows do not trigger RentCast when vendor enrichment is disabled.

## 4. Verify

- [x] 4.1 Run `go test ./...`.
- [x] 4.2 Run `cd frontend-v2 && npm test -- --run src/App.test.tsx src/App.map.integration.test.tsx src/api.test.ts`.
- [x] 4.3 Run `rtk openspec validate --type change toggle-rentcast-enrichment`.
