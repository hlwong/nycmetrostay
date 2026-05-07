## Context

The `apartment-data-table.tsx` component is the primary listing surface — every apartment row, compare checkbox, collapse/expand toggle, and transit display flows through it. The component uses `@tanstack/react-table` with shadcn/ui `Table` primitives. The collapsed state uses Radix `CollapsibleTrigger` which renders its own `<button>`.

Three issues compound here: (1) a nested-button bug where a raw `<button>` is passed through `CollapsibleTrigger asChild`, creating `<button><button>...</button></button>`, (2) duplicated `limitCompareSelection` logic across `App.tsx` and the table, and (3) transit column truncation from CSS width constraints.

## Goals / Non-Goals

**Goals:**
- Eliminate nested `<button>` by restructuring the collapsed header markup
- Deduplicate `limitCompareSelection` into a shared `src/utils/compare.ts`
- Fix transit column to display full values matching the map popup format
- Unify "checked" vs "compared" label across collapsed/expanded states
- Add keyboard accessibility (Enter to select) and consistent cursor:pointer
- Add baseline unit test suite for the component

**Non-Goals:**
- Changing the DataTable overlay/map layout (C2 — separate change)
- Adding tooltip system to table (Ch 6)
- Changing sort behavior or adding new sort dimensions
- Modifying the compare modal (CompareSheet) — that's Ch 3

## Decisions

### D1: Fix nested button by making CollapsibleTrigger the only button

The current code wraps a raw `<button>` inside `<CollapsibleTrigger asChild>`. Since `asChild` passes props through to the child, replacing the raw `<button>` with a plain `<div>` or `<span>` avoids the nesting while preserving all click behavior (CollapsibleTrigger handles the button semantics).

**Alternative considered:** Use CollapsibleTrigger without `asChild` and place a `<Button>` inside. Rejected because this changes the visual styling of the collapsed header more than necessary.

### D2: Extract `limitCompareSelection` to `src/utils/compare.ts`

Both `App.tsx` and `apartment-data-table.tsx` define:
```ts
const limitCompareSelection = (ids: number[]) => Array.from(new Set(ids)).slice(-3)
```
Extract as `export function limitCompareSelection(ids: number[]): number[]` in a new utility file. Both consumers import from it. The map popup inline logic (`prev.length < 3 && !prev.includes(id)`) stays as-is since it uses a different pattern (conditional add, not slice).

### D3: Transit column uses explicit column definition with full text

Current transit column relies on the `accessorKey` pulling a computed field. The fix defines a custom cell renderer that constructs the same "Xm subway / Ym commute" format used by the map popup, with fallback to "—" when both are null. This replaces whatever truncated accessor is currently used.

### D4: Unified label uses "compared"

Since the compare flow is about comparison (not checkbox checking), "N/3 compared" is the correct user-facing term. Both the collapsed header badge and the expanded footer badge use this term.

## Risks / Trade-offs

- **Transit column width**: Full text ("4m subway / 15m commute") is wider than truncated. Risk: horizontal scroll in narrow viewports. Mitigation: use `whitespace-nowrap` and let the column expand; the table already has horizontal scroll.
- **Keyboard selection**: Adding `onKeyDown` for Enter/Space may conflict with the table's built-in focus management from `@tanstack/react-table`. Mitigation: test with keyboard navigation through the full table.
