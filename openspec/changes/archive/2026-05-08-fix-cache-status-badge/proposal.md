## Why

The sidebar footer's "Enabled" badge from `fix-map-footer-cleanup` is hardcoded — it always shows green "Enabled" regardless of whether localStorage is actually available. In private browsing or quota-exceeded scenarios, the cache system cannot function but the UI misleadingly shows "Enabled."

## What Changes

- Add a localStorage availability check in `app-sidebar.tsx`
- Render green "Enabled" badge when cache is available, amber "Disabled" badge when unavailable

## Capabilities

### New Capabilities

<!-- None. -->

### Modified Capabilities

- `sidebar-navigation-structure`: Sidebar footer cache badge now reflects actual localStorage availability state (Enabled/Disabled) rather than a hardcoded "Enabled" value.

## Impact

- **Frontend file**: `app-sidebar.tsx` only
- **No API, backend, or database changes**
- **No new dependencies**
