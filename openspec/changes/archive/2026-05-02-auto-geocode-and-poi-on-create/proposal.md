## Why

New apartments are currently saved before they have geocode or POI context, which leaves the first map and location workflow one step behind the create flow. Users have to remember to run refresh manually after adding a listing, and that extra step is easy to miss when the apartment was just pasted in from a real URL.

## What Changes

- After a new apartment is created, automatically refresh geocode so the row gets latitude and longitude without manual follow-up.
- After geocode succeeds, automatically refresh POI data so map context, POI scoring, and display payloads are populated for the new apartment.
- Make the map snapshot reflect the newly enriched apartment so the map view does not stay stale in browser cache after create.
- Keep the create action responsive and preserve the normal manual refresh controls for repair or override.
- Keep raw apartment creation behavior intact; this change only adds automatic enrichment after create.
- Do not change vendor, commute, or subway refresh policy unless required as a dependency of geocode/POI population.

## Capabilities

### New Capabilities
- `create-apartment-auto-enrichment`: Newly created apartments automatically receive geocode and POI enrichment so they can appear in map and location-aware views without manual refresh.

### Modified Capabilities
_(none)_

## Impact

- Backend create/refresh orchestration for apartments
- Frontend-v2 create flow and post-save feedback
- Map data population for newly created apartments
- Tests covering create-time enrichment behavior across backend and frontend-v2
