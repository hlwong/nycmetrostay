## 1. Cache Contract Clarification

- [x] 1.1 Update display-radius invalidation behavior to preserve prior display payload and rely on stale-by-radius semantics
- [x] 1.2 Update cache-invalidation documentation/comments to distinguish stale marking from payload deletion

## 2. Transitional Fallback Hardening

- [x] 2.1 Restrict legacy shared-payload fallback usage to apartments missing dedicated scoring payloads
- [x] 2.2 Ensure scoring paths ignore legacy shared payloads once dedicated scoring payloads exist

## 3. Verification

- [x] 3.1 Add backend test proving POI-radius preference change preserves display payload while `Location Fit` stays unchanged
- [x] 3.2 Add backend test proving scoring ignores legacy shared payload when dedicated scoring payload exists
- [x] 3.3 Add UI test proving stale-context messaging shows cached-radius vs selected-radius until explicit POI refresh
