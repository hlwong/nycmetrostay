## Why

The map viewport shows placeholder design text as production content ("Quiet context surface..."), the pin click interaction uses a fragile 300ms manual timer instead of Leaflet's native dblclick, the "+ Compare" button in the map popup has no toggle/remove behavior, and pin selection has no visual feedback. These issues degrade the core spatial interaction surface.

## What Changes

- Remove hardcoded placeholder text from MapViewport header, replace with meaningful content or hide it.
- Replace the 300ms manual double-click heuristic with Leaflet's built-in `dblclick` event, keeping single click for selection and double click for opening details.
- Change the "+ Compare" map popup button to toggle between "+ Compare" (add) and "− Remove" (remove) instead of disabling when the apartment is already in the compare set.
- Add `selected` prop to pin markers so the active apartment's pin renders with visual distinction (highlight ring, larger size, or color shift).
- Differentiate apartment pins from POI markers: use distinct marker icon classes, sizes, or border styles so users can scan the map and identify listings vs points of interest at a glance.
- Show toast notifications when an apartment is added to or removed from the compare set via map popup.

## Capabilities

### New Capabilities

None — this change fixes bugs and polishes existing behavior within the `map-viewport-interaction`, `map-pin-safety`, and `interactive-map-view` capabilities.

### Modified Capabilities

- `map-viewport-interaction`: Pin click SHALL use Leaflet's native `dblclick` event instead of manual timing. The compare button in popups SHALL toggle between add and remove states. Selected pins SHALL render with visual distinction.
- `interactive-map-view`: The map header SHALL NOT display placeholder design text.

## Impact

- `frontend-v2/src/components/map/MapViewport.tsx` — placeholder removal, dblclick migration, compare toggle, selected pin state, POI marker icon differentiation.
- `frontend-v2/src/components/map/PinScoreDial.tsx` — support `selected` prop for visual state.
- `frontend-v2/src/components/map/POILegend.tsx` — may need update if marker style changes affect legend rendering.
