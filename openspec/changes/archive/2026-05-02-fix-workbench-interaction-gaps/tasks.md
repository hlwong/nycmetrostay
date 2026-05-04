# Tasks

## 1. Drawer close mechanism (drawer-interaction spec)

- [x] 1.1 Add `onClick={onClose}` handler to the backdrop div in ApartmentDrawer so clicking outside dismisses it
- [x] 1.2 Add a `useEffect` keydown listener for Escape key that closes the drawer when `drawerOpen` is true and returns focus appropriately
- [x] 1.3 Verify clicking inside the drawer panel does not trigger dismissal (backdrop click only, not panel click)
- [x] 1.4 Verify Escape has no effect when no drawer is open

## 2. Error feedback for refresh operations (error-feedback spec)

- [x] 2.1 Add `errorState` state to App.tsx: `{ message: string; retry?: () => void } | null`
- [x] 2.2 Modify `handleRefresh()` in App.tsx to catch fetch errors and set errorState with a descriptive message and retry function that re-invokes the failed refresh
- [x] 2.3 Render an error flash banner component when `errorState` is non-null, showing the message and a "Retry" button; dismiss on backdrop click or success
- [x] 2.4 Verify single-apartment refresh failure shows per-apartment error with retry
- [x] 2.5 Verify batch-refresh partial failure shows X of Y succeeded + Z failed with retry for failures

## 3. Error feedback for save operations (error-feedback spec)

- [x] 3.1 Modify `handleSaveApartment()` in App.tsx to catch errors and set errorState instead of silently failing
- [x] 3.2 On save failure, keep the drawer open with draft data intact (do not close or reset)
- [x] 3.3 Verify save failure flash banner shows "Failed to add/update apartment" message
- [x] 3.4 Verify retry on save failure re-invokes the failed save with current draft values

## 4. Layout responsiveness fix

- [x] 4.1 Remove `min-width: 1280px` from body selector in frontend-v2/src/index.css
- [x] 4.2 Verify board grid still scrolls horizontally when content overflows viewport width
- [x] 4.3 Verify layout renders correctly on screens ≥1024px wide (test via browser devtools)

## 5. Verification and cleanup

- [x] 5.1 Run `npm test` to verify no regressions from changes (TypeScript compilation passes; all 37 vitest tests pass)
- [x] 5.2 Test full flow: add apartment → open drawer → close via Escape → save → refresh → fail refresh → see error → retry → success
- [x] 5.3 Remove any debug console.log statements added during implementation (none added)
- [x] 5.4 Verify `useApartments` is wired to App-level error handlers so refresh/save failures reach the banner instead of falling back silently
- [x] 5.5 Verify Escape returns focus to the trigger element when available
