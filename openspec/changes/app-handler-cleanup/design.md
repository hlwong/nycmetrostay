## Context

`App.tsx` currently contains 15+ named handler functions, most of which follow the same pattern:

```tsx
function handleSearchQueryChange(value: string) {
    workspace.actions.setSearchQuery(value)
    if (value.trim()) {
        pushFlowEvent({ event_name: "viewport_search", ... })
    }
}
```

The `pushFlowEvent` helper (5 lines) and `useFaro()` call (1 line) are the scaffolding that prevents these from being inline JSX callbacks. The handlers fall into three categories:

1. **Pure pass-through + telemetry** (10 handlers): set state + optional track
2. **Local state + telemetry** (3 handlers): `setCompareOpen`, `setCompareSelectedIds`, `setApartmentSheetOpen` + track
3. **Complex** (4 handlers): `handleSaveApartment`, `openAddApartment`, `openEditApartment`, `openDetails` — have significant logic, not inlined

## Goals / Non-Goals

**Goals:**

- Extract `useTelemetryTracker(faro)` hook returning `track(eventName, context, extra?)`
- Inline category 1 handlers into JSX callbacks
- Simplify category 2 handlers to use `track()`
- Replace ad-hoc `pushFlowEvent` and inline `faro?.api.pushEvent(...)` calls with `track()`
- ~150 lines removed from `App.tsx`

**Non-Goals:**

- No change to telemetry event payloads, names, or timing
- No change to component props or behavior
- No restructuring of `useWorkspaceFilters` (that's candidate #4)
- `pushFlowEvent` is NOT extracted — it's fully replaced by `track()` from the hook

## Decisions

### 1. Hook returns a plain function, not a context

**Decision**: `useTelemetryTracker(faro)` returns `{ track }` where `track` is a stable callback using `useCallback` with `faro` as dependency.

**Rationale**: The hook only needs `faro` — no other state. A plain callback is simpler than a context provider. If telemetry needs grow, a context can be layered later.

### 2. Category 1 handlers become inline JSX

**Decision**: Pure pass-throughs like `handleSearchQueryChange` become inline:

```tsx
onSearchQueryChange={(v) => {
    workspace.actions.setSearchQuery(v)
    if (v.trim()) track("viewport_search", v.slice(0, 80))
}}
```

**Rationale**: These handlers have no local state, no complex logic. Inlining removes indirection without reducing readability — the JSX tells you what happens on the event.

### 3. Category 2 handlers stay named but use `track()`

**Decision**: `handleCompareSelectedIdsChange`, `handleCompareOpenChange`, `handleApartmentSheetOpenChange` keep their handler names but use `track()` instead of `pushFlowEvent()`.

**Rationale**: These handlers manage local state (`setCompareSelectedIds`, `setCompareOpen`) that changes across renders. Inlining would require `useCallback` wrappers — keeping them named is cleaner.

### 4. Telemetry event shape unchanged

**Decision**: The hook's `track` method takes `(eventName: string, context: string, extra?: Record<string, string>)` and constructs the same `{ event_name, flow_name, outcome, context, request_id }` payload.

**Rationale**: Identical payloads = zero behavior change. The `flow_name` and `outcome` fields vary per call site and are passed as `extra` overrides.

## Risks / Trade-offs

- **Inline callbacks re-create on every render** → React re-renders child components that accept inline functions as props. But `QuickFilterBar` and child components already receive inline callbacks today (these are currently wrapped in named handlers that are re-created each render anyway). No change in re-render behavior
- **`track` callback stability** → `useCallback(trackFn, [faro])` keeps `track` stable as long as `faro` doesn't change (it's stable from `useFaro()`)
- **Loss of handler discoverability** → Named handlers are easy to grep; inline callbacks are not. Mitigation: the `track("event_name", ...)` calls are grep-able and serve as documentation of what each callback does

## Migration Plan

1. Create `hooks/useTelemetryTracker.ts`
2. Add `const { track } = useTelemetryTracker(faro)` to `App` component
3. Replace `pushFlowEvent(...)` calls in category 2 + complex handlers with `track(...)`
4. Inline category 1 handlers
5. Remove `pushFlowEvent` function
6. Remove dead handler functions
7. `npm run build` — verify compilation
8. No rollback needed — zero behavior change

## Open Questions

None.
