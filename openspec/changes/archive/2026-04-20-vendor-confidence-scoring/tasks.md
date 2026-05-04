## 1. Backend: Add vendor provider check to confidence()

- [x] 1.1 Modify `usedFallback()` in `scoring.go` to add: `if vendor.Provider == "" { return true }`
- [x] 1.2 Verify existing confidence tests still pass (High/Medium/Low thresholds unchanged, but vendor now checked)
- [x] 1.3 Add unit test: "manual-only apartment with good location data → Medium confidence" — verify vendor.Provider = "" + all location inputs route-based → Medium
- [x] 1.4 Add unit test: "vendor-enriched apartment with good location data → High confidence" — verify vendor.Provider = "rentcast" + all location inputs route-based → High

## 2. Verification: Build and test all changes

- [x] 2.1 Run `go build ./...` in backend directory
- [x] 2.2 Run `go test ./...` in backend directory — verify scoring tests pass including new vendor confidence tests
- [x] 2.3 Verify frontend-v2 tests still pass (`npm test -- --run` in frontend-v2/)
