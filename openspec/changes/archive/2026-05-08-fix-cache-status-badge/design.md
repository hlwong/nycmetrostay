## Context

Sidebar footer badge hardcodes "Enabled" — doesn't reflect actual cache availability.

## Goals / Non-Goals

**Goals:** Make the badge reflect real localStorage availability. Show "Disabled" (amber) when unavailable.

**Non-Goals:** Changing cache implementation, adding cache control toggles.

## Decisions

### D1: localStorage probe on component mount

Perform a write-then-delete probe (`setItem` + `removeItem` in try/catch) to detect if localStorage is available. Store result in component-local state. On private browsing or quota-exceeded: `catch` block → state = disabled.

### D2: Badge variant mapping

- **Enabled:** `bg-emerald-500 text-white` (already implemented)
- **Disabled:** `bg-amber-500 text-white`

No `variant` prop needed — inline background colors suffice.

## Risks / Trade-offs

- **Performance:** The probe runs once per mount and is a trivial write/delete. Negligible overhead.
- **False negative:** Some browsers may allow the probe but fail on actual cache writes later. Mitigation: this is an indicator, not a guarantee. The probe catches the common cases (private browsing, full quota).
