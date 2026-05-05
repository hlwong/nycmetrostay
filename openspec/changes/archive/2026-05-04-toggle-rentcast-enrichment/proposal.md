## Why

RentCast still provides useful listing facts, but its API limits are severe enough that the app should not treat vendor enrichment as an always-available refresh path. Right now the refresh surface, defaults, and some tests still assume `vendor` is part of normal apartment refresh behavior, which makes it too easy for unrelated flows to trigger RentCast.

The app already treats listing URLs and address-first intake as primary, with vendor enrichment as optional and advisory. This change makes that boundary explicit and enforceable.

## What Changes

- Keep RentCast as a supported vendor-enrichment provider, but put it behind both a backend feature gate and a frontend-v2 visibility toggle.
- Ensure map-origin flows and `map_data` refresh never trigger RentCast.
- Remove implicit `vendor` refresh from defaults and require explicit user intent before vendor enrichment runs.
- Clarify that listing URL pattern inference remains local/deterministic metadata extraction, not network scraping.
- Preserve existing cached vendor payload behavior so previously fetched enrichment can still be reviewed and applied.

## Non-goals

- No replacement of RentCast with generic listing-site scraping.
- No new scraping adapters for StreetEasy, Zillow, RentHop, or other providers.
- No change to the current map DTO or map rendering stack.
- No automatic backfill of missing vendor data for existing apartments.

## Capabilities

### New Capabilities
- `vendor-enrichment-policy`: vendor enrichment is optional, explicitly gated, and isolated from non-vendor refresh flows.

### Modified Capabilities
_(none)_

## Impact

- `backend/internal/app/config.go` and refresh handlers — add and enforce vendor-enrichment gating.
- `backend/internal/integrations/providers.go` — prevent RentCast fetches when the feature is disabled and keep cached-payload behavior explicit.
- `frontend-v2/src/App.tsx`, `frontend-v2/src/hooks/useApartments.ts`, and `frontend-v2/src/workbench.ts` — remove implicit vendor refresh from defaults and gate vendor controls in the UI.
- `openspec/specs/vendor-confidence/spec.md` and related confidence logic/tests — clarify behavior when vendor enrichment is disabled or absent by policy.
- `README.md` and onboarding copy — explain vendor enrichment as optional and toggleable rather than baseline setup.
