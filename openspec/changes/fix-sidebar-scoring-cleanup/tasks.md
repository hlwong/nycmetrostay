## 1. ScoringConfigPanel — section collapsing (M4, M41)

- [ ] 1.1 Wrap Budget, Bedrooms/Bathrooms, Sqft, Feature Importance into collapse-able accordion sections.
- [ ] 1.2 Default: Feature Importance expanded; Budget, Bedrooms, Sqft collapsed.
- [ ] 1.3 Commute Destination section always visible at bottom (not in a collapsed group).
- [ ] 1.4 Verify Commute Destination is visible on a standard laptop viewport (1440×900) without scrolling.

## 2. ScoringConfigPanel — label rename (M8)

- [ ] 2.1 Change feature importance dropdown display labels: "Must Have" → "Required", "Nice to Have" → "Preferred". Internal values (`must_have`, `nice_to_have`, `dont_care`) unchanged.
- [ ] 2.2 Verify labels render as "Required", "Preferred", "Don't Care" in the UI.

## 3. Spinbutton labels (m35)

- [ ] 3.1 Add `id` and `<label htmlFor={id}>` to each `<input type="number">` in ScoringConfigPanel.
- [ ] 3.2 Verify all Budget/Bedrooms/Bathrooms/Sqft/POI spinbuttons have associated labels.

## 4. matchesSearch — neighborhood support (m39, m13)

- [ ] 4.1 In `useWorkspaceFilters.ts`, ensure `matchesSearch` searches `addressNormalized` for neighborhood/borough substrings.
- [ ] 4.2 Test that "Upper West Side" finds apartments whose `addressNormalized` contains that text.

## 5. Bedroom filter label — 2BR+ (m40)

- [ ] 5.1 In `app-sidebar.tsx`, change bedroom filter radio label from "2BR" to "2BR+" or add tooltip text.
- [ ] 5.2 Verify the filter logic remains `bedrooms >= 2`.

## 6. Sidebar placeholder text (B4)

- [ ] 6.1 In `app-sidebar.tsx`, replace "Quiet control rail" subtitle with meaningful text or remove it.

## 7. Baseline tests — ScoringConfigPanel

- [ ] 7.1 Create `frontend-v2/src/components/ScoringConfigPanel.test.tsx`.
- [ ] 7.2 Baseline: renders Budget Min/Max spinbuttons with values.
- [ ] 7.3 Baseline: renders Bedrooms Min/Max spinbuttons.
- [ ] 7.4 Baseline: renders Bathrooms Min/Max spinbuttons.
- [ ] 7.5 Baseline: renders Sqft Min/Ideal spinbuttons.
- [ ] 7.6 Baseline: renders Feature Importance dropdowns for each amenity (elevator, laundry, doorman, dishwasher, live-in super).
- [ ] 7.7 Baseline: renders POI Radius spinner.
- [ ] 7.8 Baseline: renders Commute Destination input.
- [ ] 7.9 Baseline: renders Arrive By hour/minute spinners.
- [ ] 7.10 Baseline: renders "Save filter set" button.
- [ ] 7.11 Baseline: auto-saves after 300ms debounce.
- [ ] 7.12 Baseline: Min > Max input clamps or warns.

## 8. Fix-specific tests — ScoringConfigPanel

- [ ] 8.1 Test sections collapsed by default (feature importance visible, others closed).
- [ ] 8.2 Test Commute Destination visible without scrolling.
- [ ] 8.3 Test feature importance labels render as "Required"/"Preferred"/"Don't Care".
- [ ] 8.4 Test each spinbutton has an associated accessible label.

## 9. Fix-specific tests — useWorkspaceFilters (update existing)

- [ ] 9.1 Update `useWorkspaceFilters.test.ts`: test "Upper West Side" matches apartments with neighborhood in addressNormalized.
- [ ] 9.2 Test "2BR+" filter matches 2BR, 3BR, and up.
- [ ] 9.3 Test case-insensitive matching.

## 10. Verification

- [ ] 10.1 Run `cd frontend-v2 && npx vitest run` — all tests pass.
- [ ] 10.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 10.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [ ] 10.4 QA: Verify scoring config collapsed, commute visible, labels correct, search by neighborhood works.
