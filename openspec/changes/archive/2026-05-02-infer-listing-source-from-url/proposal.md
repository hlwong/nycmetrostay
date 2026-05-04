## Why

The app already stores raw listing URLs, but it cannot yet turn those URLs into explicit provider metadata. That leaves imported apartments looking anonymous until vendor refresh fills in source fields, which makes the board and drawer less useful for tracking where a listing came from.

## What Changes

- Infer listing source metadata from recognized listing URLs when an apartment is added or edited.
- Populate `sourceName` and `sourceListingId` when the URL matches a known provider pattern.
- Preserve the raw `listingUrl` even when the provider cannot be inferred.
- Surface the inferred provider identity in the existing board and drawer source displays.
- Keep geocoding, map rendering, and vendor refresh separate from the URL-to-source inference step.

## Capabilities

### New Capabilities
- `listing-source-linking`: infer and persist provider identity from recognized listing URLs and show that linkage in the apartment UI.

## Impact

- `frontend-v2/src/apartment-utils.ts` and the apartment save flow
- `frontend-v2/src/components/ApartmentDrawer.tsx` and board source display
- `frontend-v2/src/types.ts` if URL-derived source metadata needs a dedicated helper type
- `backend/internal/app/server.go` and `backend/internal/models/models.go` if inference is centralized on save
- Existing source/provenance UI in the board and drawer
