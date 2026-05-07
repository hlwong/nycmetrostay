## 1. ErrorBanner dismiss (B2)

- [ ] 1.1 In `App.tsx`, replace `onDismiss={() => {}}` with a handler that clears `workspace.error` (e.g., `onDismiss={() => dispatch({ type: 'SET_ERROR', error: null })}`).
- [ ] 1.2 Verify error banner disappears on dismiss click.

## 2. Duplicate address submit guard (M28)

- [ ] 2.1 In `AddApartmentSheet.tsx`, update `canSubmit` logic to return `false` when `duplicateAddress` is truthy.
- [ ] 2.2 Verify submit button renders `disabled` when duplicate is detected.
- [ ] 2.3 Verify error text "That address already exists." is visible.
- [ ] 2.4 Verify error clears when address input changes.

## 3. Form placeholders (m4, m5)

- [ ] 3.1 Add placeholder text to "Listing URL" input (e.g., "https://streeteasy.com/...").
- [ ] 3.2 Add placeholder text to "Detailed Note" textarea (e.g., "Additional details about this apartment...").

## 4. View→edit transition (m42)

- [ ] 4.1 Add a brief CSS opacity transition to the content container that swaps between view and edit modes.
- [ ] 4.2 Verify mode switch is smooth (no jarring content flash).

## 5. Dead code removal

- [ ] 5.1 Delete `frontend-v2/src/components/chart-area-interactive.tsx`.
- [ ] 5.2 Search for all imports of `chart-area-interactive` and remove them.
- [ ] 5.3 Remove empty `<div className="hidden" />` from `site-header.tsx`.
- [ ] 5.4 Run `cd frontend-v2 && npx tsc --noEmit` — clean.

## 6. displayContextStale surface (m16)

- [ ] 6.1 If `computedBreakdown.displayContextStale` is true, show an amber "Data may be stale" indicator in the section-cards header.
- [ ] 6.2 If implementation is complex, defer and document decision in code comment.

## 7. Update existing tests — App.test.tsx

- [ ] 7.1 Add test: ErrorBanner renders when `workspace.error` is set.
- [ ] 7.2 Add test: ErrorBanner dismiss button clears the error.
- [ ] 7.3 Add test: ErrorBanner disappears after dismiss.

## 8. Update existing tests — AddApartmentSheet.test.tsx

- [ ] 8.1 Add test: Listing URL input has placeholder text.
- [ ] 8.2 Add test: Detailed Note textarea has placeholder text.
- [ ] 8.3 Add test: duplicate address disables submit button.
- [ ] 8.4 Add test: duplicate error text visible.
- [ ] 8.5 Add test: duplicate error clears when address changes.
- [ ] 8.6 Add test: view→edit transition preserves content (no flash).
- [ ] 8.7 Add baseline: view mode renders read-only fields, edit mode renders editable fields.

## 9. Verification

- [ ] 9.1 Run `cd frontend-v2 && npx vitest run` — all tests pass.
- [ ] 9.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 9.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [ ] 9.4 QA: Verify error dismiss, duplicate guard, placeholders, no dead code references.
