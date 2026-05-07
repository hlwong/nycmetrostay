## Context

The current layout wraps the map and DataTable in a single container. The DataTable uses `absolute` positioning to overlay the bottom-right corner of the map. The "Collapse" button hides the table entirely, leaving only a badge. This was built as a quick overlay pattern rather than a deliberate split-view design.

The workspace layout structure in `App.tsx` renders:
```
<Sidebar /> | <SectionCards /> + <MapViewport /> + <DataTable />
```

The DataTable is positioned relative to the map viewport, not at the App layout level.

## Goals / Non-Goals

**Goals:**
- Table and map visible simultaneously by default
- Table does not overlay/block the map
- Collapsed state shows compact summary (compare count, listing count)
- Map fills all available space when table is collapsed

**Non-Goals:**
- Adding drag-resize (can be added later)
- Changing sidebar behavior
- Changing the compare/detail flow
- Mobile responsiveness (desktop-first per spec)
- Adding new DataTable features — same table, different container

## Decisions

### D1: Split view using CSS flexbox, not absolute positioning

Replace the overlay pattern with a flex container:
```
┌─────┬──────────────┬─────────────────────┐
│Side │  DataTable   │       Map           │
│ bar │  (35% width) │   (remaining)       │
│     │              │                     │
└─────┴──────────────┴─────────────────────┘
```

The table panel defaults to ~35% width (400px min, 50% max). The map fills remaining space. No overlay, no z-index games.

**Alternative considered:** Floating draggable panel. Rejected — adds drag/resize complexity (react-resizable-panels or custom impl) for marginal UX gain over a fixed split. Can be added as a follow-up.

### D2: Collapsed state = slim summary bar, not hidden

Current collapse hides the table entirely. New behavior: collapsed shows a narrow vertical bar (~60px) with:
- Listing count badge
- Compare count badge ("N/3")
- Expand icon

This preserves spatial awareness of the table's existence without consuming map space.

### D3: Use shadcn ResizablePanelGroup for drag-resize

shadcn provides `ResizablePanelGroup`, `ResizablePanel`, and `ResizableHandle` (wrapping `react-resizable-panels@^4`). This gives drag-resize without additional dependencies:

```tsx
<ResizablePanelGroup orientation="horizontal">
  <ResizablePanel defaultSize={35} minSize={25} maxSize={50}>
    <DataTable />
  </ResizablePanel>
  <ResizableHandle withHandle />
  <ResizablePanel defaultSize={65}>
    <MapViewport />
  </ResizablePanel>
</ResizablePanelGroup>
```

The table panel defaults to 35% with a 25–50% range. The handle provides a visual drag affordance. This replaces the overlay pattern entirely — no absolute positioning, no z-index.

## Risks / Trade-offs

- **Table content width**: At 35% panel width on a 1440px viewport, the table gets ~500px. With 6 columns (Status, Rent, Beds, Baths, Sqft, Transit, Score), some horizontal scroll may still be needed. Mitigation: the table already supports horizontal scroll; users can drag the handle to widen the table panel up to 50%.
- **Layout churn**: Moving the DataTable from overlay to split view changes the component hierarchy. Risk: breaking the compare/detail flow that depends on current DOM structure. Mitigation: the DataTable component itself doesn't change — only its container and CSS.
