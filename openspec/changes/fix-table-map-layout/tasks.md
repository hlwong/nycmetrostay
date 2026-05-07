## 1. Install shadcn resizable component

- [ ] 1.1 Run `cd frontend-v2 && npx shadcn add resizable` to add `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle`.
- [ ] 1.2 Verify import path `@/components/ui/resizable` exists.

## 2. Restructure workspace layout from overlay to split view

- [ ] 2.1 In `App.tsx`, locate the workspace content area where MapViewport and DataTable coexist.
- [ ] 2.2 Replace overlay container with `<ResizablePanelGroup orientation="horizontal">`.
- [ ] 2.3 Wrap DataTable in `<ResizablePanel defaultSize={35} minSize={25} maxSize={50}>`.
- [ ] 2.4 Add `<ResizableHandle withHandle />` between panels.
- [ ] 2.5 Wrap MapViewport in `<ResizablePanel defaultSize={65}>`.
- [ ] 2.6 Remove all absolute-positioning CSS from the DataTable container.

## 3. Adapt DataTable for panel-container layout

- [ ] 3.1 Remove `absolute`/`fixed` positioning, `z-index`, and overlay-related CSS from the table container.
- [ ] 3.2 Set table height to fill the panel (`h-full` or flex grow).
- [ ] 3.3 Update collapsed state: show a narrow summary bar (60px) with listing count and compare count badges + expand icon.

## 4. Adapt MapViewport for flexible sizing

- [ ] 4.1 Remove fixed height/width constraints from the map container.
- [ ] 4.2 Ensure Leaflet map calls `invalidateSize()` when the panel width changes (via ResizablePanelGroup resize callback).

## 5. Constrain sidebar width (N6)

- [ ] 5.1 Add `max-w-80` (or `max-w-xs`/`max-w-sm`) to the sidebar container in `app-sidebar.tsx` to constrain it to ~320px.
- [ ] 5.2 Verify sidebar width on a 1600px viewport is ≤320px (not 1425px).
- [ ] 5.3 Verify sidebar content is still scrollable (`overflow-y-auto`) at constrained width.

## 6. Baseline tests — split layout

- [ ] 5.1 Create `frontend-v2/src/App.test.tsx` (update existing): test split view renders table and map simultaneously.
- [ ] 5.2 Test collapsed state shows summary bar with listing count and compare count.
- [ ] 5.3 Test expand restores split view at previous width.

## 6. Fix-specific tests

- [ ] 6.1 Test no overlay CSS classes on DataTable container.
- [ ] 6.2 Test collapsible summary bar shows "N/3 compared" (consistent with Ch 1 changes).
- [ ] 6.3 Test map receives `invalidateSize` on panel resize.

## 7. Verification

- [ ] 7.1 Run `cd frontend-v2 && npx vitest run` — all tests pass.
- [ ] 7.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 7.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [ ] 7.4 QA: Verify table and map visible simultaneously, no overlay blocking, resize handle works, collapse shows summary.
