## Context

`App.tsx` contains the `ErrorBanner` component with an empty `onDismiss={() => {}}` handler. This means once an error appears, users cannot clear it — a blocking UX bug. The fix is straightforward: pass `() => setError(null)` or equivalent.

`AddApartmentSheet.tsx` has a duplicate address guard that shows red error text but doesn't disable the submit button. Users click, nothing happens, and they're confused. The fix: `canSubmit` returns false when `duplicateAddress` is true.

The `chart-area-interactive.tsx` file is a raw shadcn example chart template with hardcoded "Total Visitors" data from April–June 2024 — zero relevance to the apartment domain. Delete it.

## Goals / Non-Goals

**Goals:**
- ErrorBanner dismiss clears the error
- Duplicate address disables submit button
- Form fields have placeholder text
- View→edit transition is smooth
- Dead code removed
- displayContextStale surfaced (if practical)

**Non-Goals:**
- Redesigning the error display system
- Changing the duplicate detection logic (backend)
- Implementing all unused type fields — just audit and document
- Adding new form fields

## Decisions

### D1: ErrorBanner dismiss — call setError(null)

The simplest fix: change `onDismiss={() => {}}` to `onDismiss={() => setWorkspace(draft => { draft.error = null })}` (using the Immer draft pattern that `useWorkspaceReducer` provides).

### D2: Duplicate address — disable submit AND show error

Change `canSubmit` logic: `return !duplicateAddress && <existing conditions>`. The error text already renders when `duplicateAddress` is truthy. The button gets `disabled={!canSubmit}` automatically.

### D3: View→edit transition — CSS opacity/height animation

Add a brief CSS transition (200ms opacity fade) when switching between view and edit modes. Not full animation framework — just adding `transition: opacity 0.2s` to the content container.

### D4: chart-area-interactive — full deletion

Delete the file, remove any imports referencing it, verify `tsc --noEmit` passes.

### D5: displayContextStale — surface in header or tooltip

If `displayContextStale` is `true`, show a small amber indicator in the section-cards header (e.g., "Data may be stale" badge). If implementing this adds significant complexity, defer to a follow-up change and document why.

## Risks / Trade-offs

- **ErrorBanner dismiss**: Currently the error state doesn't propagate — the banner shows but dismiss does nothing. Implement the dismiss and verify the state clears.
- **displayContextStale**: May surface false positives if the flag is not correctly maintained. Mitigation: only show when explicitly true, default to false.
