## Context

5 visibility issues found during UX audit at 1440px desktop viewport. All are CSS/text-color changes — no structural or behavioral modifications.

## Goals / Non-Goals

**Goals:** Fix text/button visibility and contrast issues. Ensure interactive elements are discoverable and readable.

**Non-Goals:** Changing component structure, adding new features, modifying layout.

## Decisions

### D1: Recenter button — add solid dark background

**Current:** `variant="outline"` with transparent bg + `borderColor: oklch(1 0 0 / 0.1)` on light OSM tiles → invisible.

**Fix:** Change to `variant="secondary"` or add explicit `className="bg-background/90 shadow-sm"` to match the fullscreen control button style. Keeps white text, adds solid backdrop.

### D2: Compare badge — add visual container

**Current:** `Badge variant="outline"` → transparent bg + faint 10% opacity border.

**Fix:** Change to `Badge variant="secondary"` which provides a subtle filled background, making the badge visually distinct from surrounding text.

### D3: Sort arrows — increase unsorted opacity

**Current:** `text-muted-foreground/40` on `<CaretUpDown>` icon for unsorted columns → nearly invisible.

**Fix:** Change to `text-muted-foreground/60`. Sorted arrows (up/down) remain at full opacity — only the neutral/unsorted indicator is affected.

### D4: Pin score dials — darken yellow-green range

**Current:** Lightness interpolation in the 50–75 score range produces `hsl(~69, ~80%, ~45%)` — too bright for white text contrast.

**Fix:** Lower the lightness stops in the interpolation:
- Stop at pos=30: l: 55 → 42
- Stop at pos=60: l: 48 → 36
- Stop at pos=100: l: 42 → 34 (kept darker for consistency)

This shifts yellow-green from ~45% lightness to ~35%, improving white-text contrast from ~2.5:1 to ~4.5:1.

### D5: Transit/borough labels — increase opacity

**Current:** `text-muted-foreground text-xs` on transit info and borough sub-labels → hard to read at small sizes.

**Fix:** Wrap in `<span className="text-muted-foreground/70">` or add explicit opacity class. Retains `text-xs` size.

## Risks / Trade-offs

- **D4 (pin dials):** Darker pins lose some "heat map" brightness differentiation at the yellow-green range. Mitigation: tiny shift — from 45% to 35% lightness is still visually distinct from the red/orange range.
- **D5 (transit labels):** Making secondary text brighter may reduce visual hierarchy between primary (address/rent) and secondary (transit) info. Mitigation: opacity bump is modest (100% → 70% opaque relative to muted-foreground, which is already muted).
