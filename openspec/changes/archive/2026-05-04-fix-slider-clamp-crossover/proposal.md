## Why

The price range slider in `frontend-v2` allows the lower and upper bound thumbs to cross — the first thumb can be dragged past the second thumb, and the clamp function that should prevent this both fails to block the crossover and swaps both thumb positions when it triggers. This produces confusing UX where dragging one thumb causes the other thumb to jump to an unexpected position.

Additionally, when the two thumbs are within one `step` of each other but have not yet crossed, no minimum-gap enforcement occurs — the gap can shrink to zero.

## What Changes

- Fix `clampRange()` in `frontend-v2/src/components/ui/slider.tsx` to:
  1. Prevent crossing: when `first > second`, swap so `first` is always ≤ `second`.
  2. Enforce minimum gap: when `second - first < step`, push `second` forward to `first + step`.
- Add a spec requirement documenting the expected slider behavior.

## Non-goals

- No change to slider styling, sizing, or visual appearance.
- No change to `minStepsBetweenThumbs` radix-ui prop handling.
- No change to the price range bounds or step value passed from the sidebar.

## Capabilities

### New Capabilities
- `frontend-v2-ui-controls`: Defines expected behavior for frontend-v2 UI control components, including the price range slider with clamp guarantees.

### Modified Capabilities
_(none)_

## Impact

- `frontend-v2/src/components/ui/slider.tsx` — `clampRange()` logic.
- `frontend-v2/src/components/app-sidebar.tsx` — no changes needed (consumer of the slider).
