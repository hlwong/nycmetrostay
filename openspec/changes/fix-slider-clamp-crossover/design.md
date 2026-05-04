## Context

The `Slider` component in `frontend-v2/src/components/ui/slider.tsx` wraps radix-ui's `SliderPrimitive.Root` and adds a custom `clampRange()` function in `onValueChange`. It is used in `app-sidebar.tsx` for the price range filter with:

- `min` / `max` = `priceRangeBounds[0]` / `priceRangeBounds[1]` (computed from apartment data)
- `step` = 100
- `value` = `[priceRange[0], priceRange[1]]` (controlled by App.tsx state)

## Current Bug

The old `clampRange()` had two issues:

```javascript
// Old code — BROKEN
if (clampedFirst > clampedSecond - step) {
    return [
        Math.min(clampedFirst, clampedSecond - step),
        Math.max(clampedSecond, clampedFirst + step),
    ];
}
```

**Bug 1 — Thumb swap:** When `first > second` (e.g., 3000, 2000) with `step=100`:
- `Math.min(3000, 1900)` = 1900, `Math.max(2000, 3100)` = 3100
- Result: `[1900, 3100]` — both thumbs moved, positions reversed

**Bug 2 — No gap enforcement:** When thumbs are within `step` but not yet crossed (e.g., `first=2000, second=2050, step=100`), the condition `2000 > 1950` is false, so the values pass through unchanged with a gap of only 50.

## Design: Two Independent Checks

Split into two separate guards, each handling one concern:

```javascript
// 1. Prevent crossing
if (clampedFirst > clampedSecond) {
    return [clampedSecond, clampedFirst];
}

// 2. Enforce minimum gap
if (clampedSecond - clampedFirst < step) {
    return [clampedFirst, clampedFirst + step];
}
```

**Check 1** — Simple swap. When `first` is dragged past `second`, positions are swapped so `first` is always the lower bound. No thumb jumping, no unexpected movement.

**Check 2** — Push second forward. When the gap shrinks below `step`, the upper thumb is nudged to maintain at least one step of separation. The lower thumb stays put.

These checks are ordered: crossing is resolved first, then gap enforcement applies only when `first ≤ second`.

## Files Affected

| File | Change |
|------|--------|
| `frontend-v2/src/components/ui/slider.tsx` | `clampRange()` — replace broken logic with two independent checks |
| `openspec/specs/frontend-v2-ui-controls/spec.md` | New spec — add slider behavior requirement |

## Verification

1. Open `frontend-v2` dev server (`npm run dev`).
2. In the sidebar price range slider, drag the left thumb past the right thumb — it should snap back without swapping positions.
3. Drag both thumbs close together (within one step, i.e., $100) — the right thumb should stay at least one step above the left.
4. Verify no TypeScript errors: `npx tsc --noEmit`.
