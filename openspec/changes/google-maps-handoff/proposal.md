## Why

Users want to hand off apartments and commute context from the comparison app into Google Maps. That is different from replacing the in-app renderer. The current app already has enough persisted map data to support this handoff, but there is no explicit capability for opening an apartment location or commute route in Google Maps.

This change adds those handoff actions directly, without forcing a frontend-v2 renderer migration.

## What Changes

- Add `Open in Google Maps` for an apartment location.
- Add `Open commute in Google Maps` for directions from the apartment to the configured commute destination.
- Surface both actions in the shared apartment drawer, and also from map-origin affordances such as pin/popover controls.
- Defer board-cell handoff actions until a later iteration so the comparison grid stays focused on scanning and ranking.
- Use existing apartment coordinates/address and preferences as the handoff source of truth.
- Keep the handoff logic separate from in-app map rendering and map-data refresh behavior.

## Non-goals

- No migration of the in-app map renderer to Google Maps JavaScript SDK.
- No new Google Places, Geocoding, or client-side routing integrations.
- No requirement that Google Maps handoff perfectly mirror the app's internal commute timestamps or cached route geometry.
- No public sharing page or embed surface in this change.

## Capabilities

### New Capabilities
- `google-maps-handoff`: opens apartment context and commute context in Google Maps from existing app data.

### Modified Capabilities
_(none)_

## Impact

- `frontend-v2/src/components/ApartmentDrawer.tsx` — add handoff actions in the shared drawer.
- `frontend-v2/src/components/MapTab.tsx` and related map UI — surface handoff actions from map-origin controls/popovers.
- `frontend-v2/src/workbench.ts` or a dedicated utility — centralize Google Maps URL construction.
- `frontend-v2/src/App.test.tsx` and map interaction tests — verify handoff URLs are built from apartment/preference state correctly.
- `README.md` and onboarding copy — clarify that Google Maps can be used as an external handoff target even when the in-app renderer is not Google-based.
