## 1. ErrorBanner dismiss (B2)

- [x] 1.1 In `App.tsx`, replace `onDismiss={() => {}}` with a handler that clears `workspace.error` (e.g., `onDismiss={() => dispatch({ type: 'SET_ERROR', error: null })}`).
- [x] 1.2 Verify error banner disappears on dismiss click.

## 2. Duplicate address submit guard (M28)

- [x] 2.1 In `AddApartmentSheet.tsx`, update `canSubmit` logic to return `false` when `duplicateAddress` is truthy.
- [x] 2.2 Verify submit button renders `disabled` when duplicate is detected.
- [x] 2.3 Verify error text "That address already exists." is visible.
- [x] 2.4 Verify error clears when address input changes.

## 3. Form placeholders (m4, m5)

- [x] 3.1 Add placeholder text to "Listing URL" input (e.g., "https://streeteasy.com/...").
- [x] 3.2 Add placeholder text to "Detailed Note" textarea (e.g., "Additional details about this apartment...").

## 4. View→edit transition (m42)

- [x] 4.1 Add a brief CSS opacity transition to the content container that swaps between view and edit modes.
- [x] 4.2 Verify mode switch is smooth (no jarring content flash).

## 5. Dead code removal

- [x] 5.1 Delete `frontend-v2/src/components/chart-area-interactive.tsx`.
- [x] 5.2 Search for all imports of `chart-area-interactive` and remove them.
- [x] 5.3 Remove empty `<div className="hidden" />` from `site-header.tsx`.
- [x] 5.4 Run `cd frontend-v2 && npx tsc --noEmit` — clean.

## 6. displayContextStale surface (m16)

- [x] 6.1 If `computedBreakdown.displayContextStale` is true, show an amber "Data may be stale" indicator in the section-cards header.
- [x] 6.2 If implementation is complex, defer and document decision in code comment.

## 7. Update existing tests — App.test.tsx

- [x] 7.1 Add test: ErrorBanner renders when `workspace.error` is set.
- [x] 7.2 Add test: ErrorBanner dismiss button clears the error.
- [x] 7.3 Add test: ErrorBanner disappears after dismiss.

## 8. Update existing tests — AddApartmentSheet.test.tsx

- [x] 8.1 Add test: Listing URL input has placeholder text.
- [x] 8.2 Add test: Detailed Note textarea has placeholder text.
- [x] 8.3 Add test: duplicate address disables submit button.
- [x] 8.4 Add test: duplicate error text visible.
- [x] 8.5 Add test: duplicate error clears when address changes.
- [x] 8.6 Add test: view→edit transition preserves content (no flash).
- [x] 8.7 Add baseline: view mode renders read-only fields, edit mode renders editable fields.

## 9. Verification

- [x] 9.1 Run `cd frontend-v2 && npx vitest run` — all tests pass.
- [x] 9.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [x] 9.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [x] 9.4 QA: Verify error dismiss, duplicate guard, placeholders, no dead code references.
