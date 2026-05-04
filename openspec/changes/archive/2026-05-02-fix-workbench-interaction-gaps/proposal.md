## Why

The frontend-v2 workbench has broken interaction patterns that cause user friction: the drawer cannot be dismissed by clicking outside or pressing Escape (trapping users), refresh/save errors are silently swallowed with a success message, and the layout forces a 1280px minimum width that breaks on common laptop screens. These gaps undermine trust in the app's reliability and make basic interactions feel broken.

## What Changes

- **Drawer close mechanism**: Add click-outside and Escape key handlers to dismiss the apartment drawer without requiring explicit button clicks
- **Error feedback visibility**: Show visible error states when refresh or save operations fail, with retry options instead of silently reporting success on failure
- **Layout responsiveness**: Remove body-level `min-width: 1280px` constraint so the workbench is viewable on smaller screens (≥1024px) while keeping horizontal scroll for the grid itself

## Capabilities

### New Capabilities
- `drawer-interaction`: Drawer dismiss via backdrop click and Escape key; keyboard accessibility for modal-like behavior
- `error-feedback`: Visible error state for refresh/save failures with retry option; prevents false success messages

### Modified Capabilities
<!-- None — no existing spec requirements are changing -->

## Impact

- **Affected files**: `frontend-v2/src/App.tsx` (drawer close handlers, error handling), `frontend-v2/src/api.ts` (error propagation from fetch), `frontend-v2/src/index.css` (body min-width removal)
- **No API changes** — all fixes are frontend-v2-only UI/behavior corrections
- **No breaking changes** — existing behavior is preserved; only adds missing interactions
