## 1. Backend: Add vendor provider check to confidence()

- [ ] 1.1 Modify `usedFallback()` in `scoring.go` to add: `if vendor.Provider == "" { return true }`
- [ ] 1.2 Verify existing confidence tests still pass (High/Medium/Low thresholds unchanged, but vendor now checked)
- [ ] 1.3 Add unit test: "manual-only apartment with good location data → Medium confidence" — verify vendor.Provider = "" + all location inputs route-based → Medium
- [ ] 1.4 Add unit test: "vendor-enriched apartment with good location data → High confidence" — verify vendor.Provider = "rentcast" + all location inputs route-based → High

## 2. Verification: Build and test all changes

- [ ] 2.1 Run `go build ./...` in backend directory
- [ ] 2.2 Run `go test ./...` in backend directory — verify scoring tests pass including new vendor confidence tests
- [ ] 2.3 Verify frontend tests still pass (`npm test -- --run` in frontend/)
