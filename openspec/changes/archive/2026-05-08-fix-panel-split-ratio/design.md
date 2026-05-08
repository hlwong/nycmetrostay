## Context

react-resizable-panels v4.11.0 — valid PanelGroup props: `onLayoutChanged` (once per drag-end) and `defaultLayout` (initial sizes). No `autoSaveId` or `onLayout` in this version.

## Goals / Non-Goals

**Goals:** Map gets its full 60% allocation. User can freely resize without hitting max constraints.

**Non-Goals:** Layout persistence across reloads (requires `autoSaveId` which doesn't exist in v4.11.0 — deferred to later enhancement).

## Decisions

### D1: Revert to `defaultSize` — keep `minSize`, remove `maxSize`

`defaultSize` IS the correct Panel prop in v4. With `minSize={20}` on both panels, flex can't collapse either below 20%.

### D2: Use `onLayoutChanged` on PanelGroup

`onLayoutChanged` fires once per drag-end with a Layout object. Convert to array via `Object.values()` for state tracking:
```tsx
onLayoutChanged={(layout) => setPanelSizes(Object.values(layout))}
```

### D3: Skip persistence

`autoSaveId` does not exist in v4.11.0 GroupProps. Persistence can be added manually via localStorage in a follow-up if needed.

## Risks / Trade-offs

- **No persistence:** User's panel split resets to 60/40 on reload. Mitigation: acceptable for now — the default split is the most useful layout anyway.
