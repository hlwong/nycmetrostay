## Context

The frontend-v2 workbench (`App.tsx`) has three interaction gaps identified during a codebase pressure test: the drawer cannot be dismissed by clicking outside or pressing Escape, refresh/save errors are silently swallowed (a success flash message is shown even when the API call fails), and the body-level `min-width: 1280px` constraint breaks the layout on common laptop screens (1366×768). These are frontend-v2-only issues requiring no backend changes.

Current state: The drawer uses a backdrop div with `role="presentation"` but has no onClick handler. Error handling in `api.ts` catches fetch failures and falls back to demo data, but the flash message always says "success." The CSS sets `body { min-width: 1280px }`.

## Goals / Non-Goals

**Goals:**
- Drawer closes on backdrop click and Escape key press
- Refresh/save errors are visible with retry options instead of false success messages
- Layout works on screens ≥1024px wide (removes the 1280px body constraint)

**Non-Goals:**
- Scroll position preservation after sort/refresh (deferred — noted in MEMORY.md as a scale-dependent enhancement)
- Empty state CTA for "no apartments" view (minor polish, deferred)
- Any backend API changes

## Decisions

### Decision 1: Drawer close via backdrop click and Escape key

**Choice**: Add `onClick={onClose}` to the backdrop div and a `useEffect` listener for `keydown` on Escape. Focus returns to the trigger element (or first board interactive element if no specific trigger tracked).

**Alternatives considered:**
- Use React Portal + focus trap → overkill for a single drawer; adds complexity without benefit at this scale
- Close only on button click → current broken behavior, user complaint

### Decision 2: Error handling architecture — propagate errors instead of swallowing them

**Choice**: Modify `api.ts` to throw errors instead of silently falling back. The `App.tsx` handlers catch these and set an error state that renders a persistent flash banner with retry buttons. Retry re-invokes the failed operation with the same parameters.

**Alternatives considered:**
- Silent fallback + demo data → current behavior (users think success when it failed)
- Toast notifications → adds dependency; flash banners already exist in the codebase and serve this purpose

### Decision 3: Error state stored as component-level state, not global

**Choice**: Add `errorState` to App.tsx's local state (`useState<{ message: string; retry?: () => void } | null>`). This keeps errors scoped to the current view without needing a global store.

**Alternatives considered:**
- Global context → unnecessary complexity for 2 error sources (refresh + save)
- Per-apartment error tracking → over-engineered; batch operations share one error state

### Decision 4: Body min-width removed, grid scroll preserved

**Choice**: Remove `body { min-width: 1280px }` from index.css. The board grid already has `overflow-x: auto` and `min-width: max-content`, so horizontal scrolling is handled correctly without the body-level constraint.

**Alternatives considered:**
- Reduce to 1024px → still too wide for some tablets; better to remove entirely and let content dictate width
- Keep but add responsive breakpoint → adds CSS complexity for no benefit; the grid scrolls horizontally anyway

## Pressure-test notes

- The error-feedback path should be treated as incomplete until App passes real error callbacks into `useApartments`; no-op hooks defeat the spec even if the banner component exists.
- Drawer dismissal must stay panel-safe: backdrop clicks only, Escape to close, and focus should return to the trigger when the trigger is known.

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| Escape key closes unexpected elements if focus is inside drawer form inputs | Scope Escape handler to only trigger when drawer is open (use `drawerOpen` state gate) |
| Error retry re-triggers the same failed operation indefinitely | Limit retries implicitly — user can dismiss error and try a different apartment or clear selection |
| Removing body min-width may cause layout shifts on very wide screens | Grid already uses `min-width: max-content`; no layout change expected, only removal of scroll restriction |

## Migration Plan

No migration needed. All changes are frontend-v2-only behavioral corrections that improve existing interactions without changing data models, APIs, or spec-level requirements.

1. Update `App.tsx`: add backdrop click handler, Escape key listener, error state management
2. Update `api.ts`: propagate errors instead of silent fallback for save operations (refresh already falls back to demo gracefully)
3. Update `index.css`: remove body min-width constraint
4. Verify: open drawer → close via backdrop/Escape; fail refresh → see error banner with retry

## Open Questions

- None identified. All requirements are clear from the pressure test findings and spec definitions above.
