## Context

The app already stores everything needed for a useful Google Maps handoff:

- apartment address and coordinates
- the configured commute destination in preferences
- map DTO context such as POIs and route freshness for in-app comparison

The missing piece is an explicit handoff affordance. Users should be able to jump from an apartment in the app to Google Maps for broader navigation context without conflating that need with the in-app renderer choice.

## Goals / Non-Goals

**Goals:**
- Let users open an apartment directly in Google Maps.
- Let users open commute directions from the apartment to the configured destination in Google Maps.
- Surface these actions first in the shared drawer and also from map-origin affordances where useful.
- Build handoff URLs from existing app state without adding new provider dependencies.

**Non-Goals:**
- No frontend-v2 Google Maps SDK integration.
- No new backend endpoint for handoff generation.
- No attempt to export the app's exact cached route polyline into Google Maps.
- No public share page or persistent external snapshot in this change.

## Decisions

### 1. Handoff is an external-link feature, not a renderer choice
- The app should construct Google Maps URLs from its existing state and let the browser open them.
- Rationale: this solves the user need directly without introducing frontend-v2 map-vendor migration risk.

### 2. Apartment handoff prefers coordinates, then falls back to address
- If apartment coordinates exist, the handoff should use them for precise map targeting.
- If coordinates are missing, the handoff should fall back to the saved address as a Google Maps query.
- Rationale: coordinates are more stable when present, but the action should still work before geocoding succeeds.

### 3. Commute handoff uses apartment origin plus configured destination in transit mode
- The commute action should use the apartment as origin and the saved commute destination as destination.
- The initial behavior should request transit directions without trying to preserve the app's arrive-by time.
- Rationale: plain transit directions are simpler, stable, and match the agreed default.

### 4. Shared drawer is the primary handoff surface
- Both actions should appear in the shared drawer for a given apartment.
- Map-origin surfaces such as pin/popover controls should also expose these actions in the first version, but the drawer is the canonical primary surface.
- Board cells should not expose these actions in the first version.
- Rationale: the drawer already concentrates per-apartment actions and stays usable from both board and map contexts, while the comparison grid should remain focused on dense scanning rather than per-row action chrome.

## Risks / Trade-offs

- [Risk] Google Maps directions may not match the app's cached commute route exactly. → Mitigation: treat handoff as a convenience action, not a fidelity guarantee.
- [Risk] Missing coordinates or commute destination can make the actions feel inconsistent. → Mitigation: fall back to address query for apartment handoff and disable/explain commute handoff when destination is missing.
- [Risk] Users may infer that the in-app map is Google-powered. → Mitigation: keep copy explicit that handoff target and in-app renderer are separate concerns.

## Migration Plan

1. Add a small frontend-v2 utility to build Google Maps handoff URLs from apartment and preference state.
2. Add apartment and commute handoff buttons to the shared drawer.
3. Add the same actions to map-origin affordances such as pin/popover controls.
4. Add tests for coordinates-present, coordinates-missing, and destination-missing behavior.

## Open Questions

- None at the design level. Board-cell handoff actions are explicitly deferred from the first version.
