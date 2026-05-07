## Why

Several critical bugs exist in form and error-handling code: the ErrorBanner dismiss button calls an empty function (errors are permanently stuck), the duplicate address detection shows error text but leaves the submit button enabled, form fields lack placeholder text, the add/edit sheet has a jarring mode switch with no transition, and dead code (unused chart component, empty divs, unused type fields) clutters the codebase.

## What Changes

- Implement the ErrorBanner dismiss handler to clear `workspace.error` (critical bug).
- Disable the submit button in `AddApartmentSheet` when a duplicate address is detected.
- Add placeholder text to "Listing URL" and "Detailed Note" fields.
- Add a smooth transition when switching between view and edit modes in `AddApartmentSheet`.
- Remove unused `chart-area-interactive.tsx` component.
- Remove empty placeholder `<div className="hidden" />` from `site-header.tsx`.
- Audit and surface the `displayContextStale` flag in the UI (inform users when data is outdated).
- Clean unused type fields or mark them for future use in documentation.

## Capabilities

### New Capabilities

- `error-banner-form-polish`: Error banners SHALL be dismissible, duplicate address detection SHALL disable form submission, and form fields SHALL have placeholder text.

### Modified Capabilities

None — no existing spec requirements are changing.

## Impact

- `frontend-v2/src/App.tsx` — implement ErrorBanner dismiss handler.
- `frontend-v2/src/components/AddApartmentSheet.tsx` — duplicate address submit guard, placeholders, view→edit transition.
- `frontend-v2/src/components/site-header.tsx` — remove empty div.
- `frontend-v2/src/components/chart-area-interactive.tsx` — delete file, remove imports.
- `frontend-v2/src/types/index.ts` — audit unused fields, mark for future use.
