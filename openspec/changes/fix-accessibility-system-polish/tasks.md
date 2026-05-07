## 1. Tooltips on interactive elements (m33)

- [ ] 1.1 Add tooltip to sidebar collapsible sections (Core filters, Secondary filters, Scoring Config) explaining content.
- [ ] 1.2 Add tooltip to sort dropdown: "Sort apartments by score, price, or other dimensions".
- [ ] 1.3 Add tooltip to map popup "Maps" button: "Open location in Google Maps".
- [ ] 1.4 Add tooltip to map popup "Commute" button: "Get commute directions".
- [ ] 1.5 Add tooltips to scoring config spinbuttons (Budget, Bedrooms, Bathrooms, Sqft, POI Radius): brief explanation of impact.
- [ ] 1.6 Add tooltip to disabled "Compare checked" button: "Select 2–3 apartments to compare".
- [ ] 1.7 Add tooltips to section-cards status badges explaining their meaning.

## 2. Disabled button visual distinction (m37)

- [ ] 2.1 Add CSS rule: disabled outline buttons get `opacity-50 cursor-not-allowed`.
- [ ] 2.2 Verify "Compare checked" button (disabled) is visibly distinct from enabled outline buttons.
- [ ] 2.3 Verify "Edit" button (when disabled) is visibly distinct from enabled.

## 3. Keyboard shortcut hints (m36)

- [ ] 3.1 Add `⌘K` / `Ctrl+K` keyboard shortcut hint near the sidebar toggle or in sidebar header.
- [ ] 3.2 Add `Esc` keyboard shortcut hint near dialog close buttons.
- [ ] 3.3 Render hints as `<kbd>` elements with standard styling.
- [ ] 3.4 Wire `aria-keyshortcuts` attribute on elements with associated shortcuts.

## 4. Verification

- [ ] 4.1 QA: Hover all tooltipped elements, verify tooltips appear with correct text.
- [ ] 4.2 QA: Verify disabled buttons have reduced opacity vs enabled.
- [ ] 4.3 QA: Verify keyboard shortcut hints visible in sidebar and dialog areas.
- [ ] 4.4 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 4.5 Run `cd frontend-v2 && npx biome check src/` — no new errors.
