## Context

The product already assumes address-first intake and optional vendor enrichment. Listing URLs are preserved as provenance, and recognized URL patterns already populate `sourceName` / `sourceListingId` without any network call. RentCast sits on top of that as an advisory fact-enrichment layer, not as the canonical source of apartment truth.

The current implementation does not enforce that distinction strongly enough:

- board refresh defaults still include `vendor`
- empty-domain refresh defaults on the backend still include `vendor`
- map-origin refresh paths can accidentally inherit board refresh domains unless they are fenced off
- onboarding copy still presents `RENTCAST_API_KEY` as a normal optional provider without stressing that it is expensive and separately governed

This change is about policy and guardrails, not about removing vendor enrichment entirely.

## Goals / Non-Goals

**Goals:**
- Keep RentCast available when explicitly enabled.
- Make vendor enrichment impossible to trigger accidentally from map flows or broad refresh defaults.
- Let the backend be the source of truth for whether vendor enrichment is currently allowed.
- Keep listing URL provenance and cached vendor payload review usable even when live vendor fetching is disabled.

**Non-Goals:**
- No generic HTML scraping of listing pages.
- No hidden fallback from disabled RentCast to page scraping.
- No change to save-time URL pattern inference.
- No automatic vendor enrichment on create, save, or page load.

## Decisions

### 1. Vendor enrichment is governed by both backend and frontend-v2 toggles
- The backend should expose a hard gate for live vendor enrichment, driven by configuration.
- The frontend-v2 should expose vendor controls only when vendor enrichment is enabled for the current environment/session.
- Rationale: the backend must prevent accidental API spend, while the frontend-v2 should make the feature visible only when usable.

### 2. Vendor enrichment is never part of implicit refresh defaults
- Empty-domain refresh behavior should no longer include `vendor`.
- Board defaults should no longer preselect `vendor`.
- Map-origin refresh actions should always be `map_data` only and never inherit vendor.
- Rationale: vendor refresh is expensive, optional, and unrelated to map correctness.

### 3. Cached vendor payloads remain readable when live vendor fetch is disabled
- Previously fetched `VendorPayloadJSON` and `VendorSuggestion` should still be surfaced and applicable in the UI.
- Disabling vendor enrichment blocks new outbound RentCast fetches; it does not erase existing advisory data.
- Rationale: feature gating should stop spend, not destroy already collected value.

### 4. Listing URL provenance stays deterministic and separate from vendor enrichment
- Save-time source inference from recognized URLs remains the low-risk baseline.
- RentCast enrichment stays a separate optional step that can augment apartment facts.
- Rationale: this preserves the existing product boundary and avoids turning scraping/import into a hidden dependency.

### 5. Confidence semantics must tolerate vendor policy being off
- Vendor confidence should not imply that RentCast is expected to run in every environment.
- The confidence spec and tests should distinguish:
  - no vendor enrichment because it was never requested
  - no vendor enrichment because policy disabled it
  - vendor enrichment present from a prior cached payload
- Rationale: confidence language should reflect optional enrichment, not mandatory enrichment.

## Risks / Trade-offs

- [Risk] Disabling or hiding vendor refresh may make some apartments look less complete. → Mitigation: keep listing URL provenance visible and preserve cached vendor suggestions when they already exist.
- [Risk] Existing tests and docs assume `vendor` is part of standard refresh flows. → Mitigation: update them in the same change so the new contract is explicit.
- [Risk] A frontend-v2-only toggle could drift from backend policy. → Mitigation: backend remains the enforcement point; frontend-v2 only mirrors capability.

## Migration Plan

1. Add backend configuration for vendor-enrichment enablement.
2. Remove `vendor` from implicit refresh defaults in backend and frontend-v2.
3. Update UI controls and copy so vendor actions appear only when enabled.
4. Keep cached vendor payload display/apply paths working.
5. Update confidence/docs/tests to reflect optional vendor policy.

## Open Questions

- Should the frontend-v2 toggle be environment-wide only, or should a user be able to turn vendor enrichment on/off at runtime when the backend allows it?
