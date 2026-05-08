## Context

The current workspace layout has 7 issues confirmed by DOM inspection on `localhost:5173`:

1. **SectionCards** consumes ~390px (`grid-cols-4` → 46% of container) for 4 non-actionable aggregate stats (listings, median rent, best score, selected). These values are seen once on load and never interacted with.
2. **Map panel flex-grow inverted** — map `ResizablePanel` renders at 75px despite `defaultSize={60}`. Flex-grow is inverted: map gets ~19%, table gets ~81%. Root cause: `CardContent` inside MapViewport has `min-h-96` (384px), conflicting with the panel's constrained height.
3. **DataTable Card wrapper** — uses `Card → CardHeader("Datatable") → CardContent → Collapsible → Table` which adds shadow, border-radius, padding with no functional value — shadcn Radix data-table uses flat div structure.
4. **MapViewport Card header** — `CardHeader` with "Map viewport" title + "Interactive map view" subtitle consumes ~97px in an already-constrained panel. Pure decoration.
5. **Orphaned badge** — when sidebar collapses to icon-only, the "Active" Badge remains visible as a contextless pill while the status text hides via `group-data-[collapsible=icon]:hidden`.
6. **Collapsible conflicts with resizable** — DataTable has both a resizable handle (drag) and a Collapse button. Collapsing hides table content but doesn't resize the panel, creating empty space. Two competing paradigms.
7. **Panel resize limits** — `minSize={30}` / `maxSize={75}` prevent the user from fully expanding the map or table.

All changes are frontend-only. No API, backend, or database changes.

## Goals / Non-Goals

**Goals:**
- Reclaim vertical space by removing SectionCards and moving key metrics inline
- Fix map panel sizing so the 60/40 default split actually renders
- Simplify DataTable and MapViewport to flat div structures (no Card wrappers)
- Remove Collapsible — resizable handle is the sole panel-sizing mechanism
- Fix orphaned badge in collapsed sidebar
- Remove panel resize limits for full user control

**Non-Goals:**
- Changing the resizable panel library (keeping shadcn `ResizablePanelGroup`)
- Altering the sidebar filter/scoring popover structure
- Modifying the narrow/mobile layout stack behavior
- Adding new features or metrics
- Changing the SummaryBar component (it disappears with Collapsible removal)

## Decisions

### D1: Remove SectionCards — metrics move to DataTable toolbar badges

**Rationale:** The 4 SectionCards consume 390px for values the user glances at once. The listing count is already redundant with the header + DataTable badge. The remaining 3 (median rent, best score, selected apartment) can live as compact badges in the DataTable action bar, freeing ~390px for the map/table split.

**Toolbar badge layout (left-to-right):**
```
[Listings: N] [Median: $X,XXX] [Best: YY] [Selected: address...]  |  [0/3 compared]  [Columns ▼] [Add] [Edit]
```
- Left section: workspace metric badges (secondary variant, compact)
- Center gap: natural flex space
- Right section: existing actions (compare badge, column visibility, Add, Edit)
- All on one line with `border-b` separator from the table body

**Alternatives considered:**
- Collapse SectionCards by default with expand toggle — still wastes space when expanded, adds complexity
- Shrink SectionCards to a single row of compact chips — still a separate container competing for vertical space

### D2: Strip Card wrappers from DataTable and MapViewport

**Rationale:** Both components are wrapped in `<Card>` for shadow/border/padding decoration. In a split-panel layout where every pixel matters, this is dead weight. The DataTable's border/shadow is redundant — the resizable panel boundary provides visual separation. MapViewport's CardHeader "Map viewport" title tells the user nothing they don't already know.

**DataTable:** Replace `Card → CardHeader → CardContent → CardFooter` with flat `<div>` structure:
```
div.container (flex, h-full, overflow-hidden)
  div.toolbar (action bar with badges + buttons, border-b)
  div.table-wrapper (overflow-auto, flex-1)
    Table (existing tanstack/react-table)
  div.pagination (border-t, existing footer controls)
```

**MapViewport:** Replace `Card → CardHeader → CardContent` with a flat `<div className="relative flex-1">` that the map fills entirely. The score badge and map focus label overlay on the map surface via absolute positioning (already the pattern for the "Active"/"Filtered view" badge).

### D3: Fix map panel sizing — use controlled ResizablePanel mode

**Rationale:** The current `defaultSize` + `onResize` pattern is uncontrolled — the ResizablePanelGroup manages internal sizes, but flex children with `min-h-96` override the layout. The fix: use `size` prop (controlled mode) on both panels and remove the `min-h-96`.

Additionally, removing the Card wrapper from MapViewport eliminates the `min-h-96` constraint that causes the 75px panel bug.

### D4: Remove Collapsible from DataTable

**Rationale:** Two mechanisms for the same thing (resize handle vs collapse button) is confusing. The collapse button hides content without resizing the panel — leaving empty space. The resizable handle gives precise control. Removing Collapsible simplifies the component tree and eliminates the empty-space-on-collapse behavior.

The `dockOpen` state, `onCollapse` callback, and `SummaryBar` component are removed. The DataTable is always visible (user shrinks the panel if they want less DataTable).

### D5: Relax panel resize limits — remove max, keep soft minimum

**Rationale:** `maxSize={75}` prevents users from fully expanding either panel — removed. `minSize={30}` is too aggressive (30% of a tall container is still hundreds of pixels of dead space) — reduced to `minSize={20}` as a soft guard. The shadcn ResizablePanelGroup also enforces a pixel-level minimum (~40px) independently, so the 20% value prevents truly unusable tiny panels without blocking reasonable expansions like 85% map / 15% table.

### D6: Fix sidebar collapse CSS for orphaned badge

**Rationale:** The `group-data-[collapsible=icon]:hidden` class hides the status text but not the adjacent Badge. Add the same class to the Badge wrapper so it also hides in collapsed mode. The Badge is meaningless without the status text context.

## Risks / Trade-offs

- **SectionCards removal:** Users lose at-a-glance median rent and best score outside the DataTable. Mitigation: these move to badges in the DataTable toolbar, still visible above the table.
- **Collapsible removal:** Users who relied on the collapse button to "hide" the table lose that affordance. Mitigation: the resizable handle provides the same capability with more control. The SummaryBar (collapsed header with listing count) is no longer needed.
- **Relaxed resize limits:** Removing maxSize and lowering minSize to 20% means users can create extreme splits (e.g., 95% map). Mitigation: the shadcn ResizablePanelGroup enforces a pixel-level minimum (~40px), and minSize=20 provides a percentage-level floor. Users who drag to extremes can always drag back.
