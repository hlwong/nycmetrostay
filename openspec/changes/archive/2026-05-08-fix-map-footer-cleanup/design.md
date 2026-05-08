## Context

Two redundant/decorative UI elements identified post-visibility-audit. Both are simple removals + one text/badge revision. No structural changes, no new components.

## Goals / Non-Goals

**Goals:** Remove redundant map overlay badge. Clean up sidebar footer wording.

**Non-Goals:** Changing any other map overlay elements (score badge, POI legend, zoom controls stay). Removing or modifying the Recenter button (stays — see rejected proposal item). Modifying cache behavior logic.

## Decisions

### D1: Remove map focus label badge

**Rationale:** The "Active" / "Filtered view" badge at top-left of the map duplicates the sidebar footer's workspace status. Having two "Active" badges on screen (map overlay + sidebar footer) is confusing. The sidebar footer is the canonical location for workspace status. The map already conveys filter state implicitly (filtered apartments have pins, filtered-out apartments don't).

### D2: Revise sidebar footer to "Local Cache" + "Enabled" badge

**Rationale:** "Cache-first · Active" is verbose and uses informal phrasing ("Cache-first" is an implementation detail, not a user-facing concept). "Local Cache" is cleaner and self-descriptive. Adding a green "Enabled" badge provides a clear visual indicator that caching is active, without needing a full status sentence.

The badge uses shadcn `variant="default"` which already maps to green styling in the current theme. No custom color overrides needed.

## Risks / Trade-offs

- **Map focus label removal:** Users who relied on the map overlay to know their filter mode now only see it in the sidebar footer. Mitigation: the sidebar footer is always visible (when sidebar is expanded), and filter state is already evident from the visible apartment pins.
