## 1. Tooltips — sidebar (app-sidebar.tsx, ScoringConfigPanel.tsx)

- [ ] 1.1 Wrap "Core Filters" section header with `<Tooltip>`: "Filter apartments by bedrooms and price range".
- [ ] 1.2 Wrap "Secondary Filters" section header with `<Tooltip>`: "Filter by amenities, transit, and exclusions".
- [ ] 1.3 Wrap "Scoring Config" section header with `<Tooltip>`: "Adjust scoring weights and commute preferences".
- [ ] 1.4 Add tooltip to sort dropdown: "Sort apartments by score, price, or other dimensions".
- [ ] 1.5 Add `<label htmlFor>` associations for sort dropdown (separate from tooltip — a11y fix).
- [ ] 1.6 Add tooltip to Budget Min/Max spinbuttons: "Monthly rent range for scoring".
- [ ] 1.7 Add tooltip to Bedrooms Min/Max spinbuttons: "Number of bedrooms for scoring".
- [ ] 1.8 Add tooltip to Bathrooms Min/Max spinbuttons: "Number of bathrooms for scoring".
- [ ] 1.9 Add tooltip to Sqft Min/Ideal spinbuttons: "Square footage range for scoring".
- [ ] 1.10 Add tooltip to POI Radius spinner: "Walking distance radius for points of interest".

## 2. Tooltips — map popup (MapViewport.tsx)

- [ ] 2.1 Add tooltip to "Maps" button: "Open location in Google Maps".
- [ ] 2.2 Add tooltip to "Commute" button: "Get commute directions to configured destination".

## 3. Tooltips — DataTable (apartment-data-table.tsx)

- [ ] 3.1 Add tooltip to disabled "Compare checked" button: "Select at least 2 apartments to compare".
- [ ] 3.2 Add tooltip when button is enabled (≥2 selected): "Compare selected apartments".
- [ ] 3.3 Add tooltip to "Refresh" row buttons: "Refresh data for this apartment".

## 4. Tooltips — section cards (section-cards.tsx)

- [x] 4.1 Add tooltip to "Listings" badge: "Number of apartments in the current workspace".
- [x] 4.2 Add tooltip to "Median Rent": "Midpoint rent across all listings".
- [x] 4.3 Add tooltip to "Selected" field: "Currently selected apartment (click a pin or table row to change)".

## 5. Tooltips — CompareSheet (CompareSheet.tsx)

- [ ] 5.1 Add tooltip to "Selected" rank label: "Your baseline apartment for comparison".
- [ ] 5.2 Add tooltip to "Alternative 1" / "Alternative 2" labels: "Comparison apartment".
- [ ] 5.3 Add tooltip to score badges: show `searchFitScore` + `reviewAdjustment` = `finalDecisionScore` breakdown.

## 6. Disabled button visual distinction (m37)

- [ ] 6.1 Add global CSS rule in `src/index.css` or Tailwind layer: `.btn-outline:disabled { opacity: 0.5; cursor: not-allowed; }`.
- [ ] 6.2 Verify "Compare checked" button (disabled, <2 selected) has `opacity-50 cursor-not-allowed`.
- [ ] 6.3 Verify "Edit" button (when disabled) has `opacity-50 cursor-not-allowed`.
- [ ] 6.4 Audit all `<Button>` instances: verify consistent disabled styling across outline, default, and secondary variants.

## 7. Keyboard shortcut hints (m36)

- [ ] 7.1 Add `<kbd>⌘K</kbd>` hint near sidebar toggle. Style with standard `<kbd>` CSS (monospace, border, background).
- [ ] 7.2 Wire `aria-keyshortcuts="Meta+K"` on sidebar toggle button.
- [ ] 7.3 Add `<kbd>Esc</kbd>` hint near dialog close buttons (AddApartmentSheet, CompareSheet, ApartmentDetailsDialog).
- [ ] 7.4 Wire `aria-keyshortcuts="Escape"` on dialog close buttons.

## 8. Unit tests — tooltip rendering

- [ ] 8.1 Test sidebar collapsible section tooltips render on hover (use `userEvent.hover` + `screen.getByRole('tooltip')`).
- [ ] 8.2 Test map popup "Maps" and "Commute" button tooltips.
- [ ] 8.3 Test disabled "Compare checked" button tooltip.
- [ ] 8.4 Test scoring config spinbutton tooltips.
- [ ] 8.5 Test CompareSheet rank label tooltips.

## 9. Unit tests — disabled button styling

- [ ] 9.1 Test disabled outline button has computed opacity < 1.
- [ ] 9.2 Test disabled button has `cursor: not-allowed`.

## 10. Unit tests — keyboard shortcut hints

- [ ] 10.1 Test `<kbd>` element visible in sidebar header.
- [ ] 10.2 Test `aria-keyshortcuts` attribute present on sidebar toggle.
- [ ] 10.3 Test `<kbd>Esc</kbd>` visible in dialog close areas.

## 11. Verification

- [ ] 11.1 Run `cd frontend-v2 && npx vitest run` — all tests pass.
- [ ] 11.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 11.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [ ] 11.4 QA: Hover all tooltipped elements, verify correct text. Verify disabled button opacity. Verify shortcut hints visible.
