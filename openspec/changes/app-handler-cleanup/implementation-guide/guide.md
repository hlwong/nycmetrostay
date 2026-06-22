# Implementation Guide: app-handler-cleanup

**Goal**: Extract telemetry into a `useTelemetryTracker` hook, inline 11 pass-through handlers in `App.tsx`, remove dead code.

---

## STEP 1: Create `useTelemetryTracker` hook

**File**: NEW — `frontend-v2/src/hooks/useTelemetryTracker.ts`

```typescript
import { useCallback } from "react"
import { generateRequestId } from "@/api/request-id"
import type { FaroInstance } from "@/observability/faro.config"

export interface TelemetryTracker {
    track: (
        eventName: string,
        context: string,
        extra?: Record<string, string>
    ) => void
}

export function useTelemetryTracker(
    faro: FaroInstance | undefined
): TelemetryTracker {
    const track = useCallback(
        (
            eventName: string,
            context: string,
            extra?: Record<string, string>
        ) => {
            try {
                faro?.api.pushEvent("flow_event", {
                    event_name: eventName,
                    flow_name: "workspace_interaction",
                    outcome: "success",
                    context,
                    request_id: generateRequestId(),
                    ...extra,
                })
            } catch {
                // fire-and-forget
            }
        },
        [faro]
    )

    return { track }
}
```

**Verify**: `npx tsc --noEmit` compiles (from `frontend-v2/`).

---

## STEP 2: Integrate hook into `App.tsx`

**File**: `frontend-v2/src/App.tsx`

### Step 2a: Import and invoke

Add import (after existing `useWorkspaceFilters` import, around line 41):

```typescript
import { useTelemetryTracker } from "@/hooks/useTelemetryTracker"
```

Inside `App()` function, after `const faro = useFaro()`:

```typescript
const { track } = useTelemetryTracker(faro)
```

### Step 2b: Replace `pushFlowEvent` calls that stay as handlers

These 4 handlers currently call `pushFlowEvent` and will be inlined — replace with `track()`:

**`handleSearchQueryChange`** (line 142): Replace `pushFlowEvent({...})` with:

```typescript
track("viewport_search", `search: ${value.slice(0, 80)}`)
```

**`handleBedroomsChange`** (line 155): Replace `pushFlowEvent({...})` with:

```typescript
track("viewport_search", `bedrooms: ${value}`)
```

**`handlePriceRangeChange`** (line 170): Replace `pushFlowEvent({...})` with:

```typescript
track("viewport_search", `price: $${value[0]}-$${value[1]}`)
```

**`handleSelectApartment`** (line 222): Replace `pushFlowEvent({...})` with:

```typescript
track("apartment_focus_changed", `selected apartment ${id}`)
```

### Step 2c: Replace `pushFlowEvent` in category-2 handlers (telemetry, no inlining)

These 2 handlers use telemetry but get inline replacement for the `pushFlowEvent` call, not the handler itself:

**`handleCompareSelectedIdsChange`** (line 239): Replace `pushFlowEvent({...})` with:

```typescript
track("compare_set_changed", `compare_count: ${Math.min(ids.length, 3)}`)
```

**`handleCompareOpenChange`** (line 251): Replace `pushFlowEvent({...})` with:

```typescript
track(
    open ? "compare_mode_entered" : "compare_mode_exited",
    `compare_count: ${normalizedCompareSelectedIds.length}`
)
```

### Step 2d: Replace `pushFlowEvent` in map-popup inline callbacks (line 551, 571, 610)

These 3 callbacks inline `pushFlowEvent` directly in JSX props. Replace each with `track(...)`:

**Map popup compare add** (line 551): Replace the `pushFlowEvent({...})` block with:

```typescript
track("compare_set_changed", "surface: map_popup")
```

**Map popup compare remove** (line 571): Replace the `pushFlowEvent({...})` block with:

```typescript
track("compare_set_removed", "surface: map_popup")
```

**Table compare button** (line 610): Replace the `pushFlowEvent({...})` block with:

```typescript
track(
    "compare_mode_entered",
    `compare_count: ${normalizedCompareSelectedIds.length}`
)
```

---

## STEP 3: Inline pass-through handlers

For each handler below, delete the function declaration and replace the JSX prop reference with the inlined logic.

### Handlers WITHOUT telemetry (just rename the JSX prop)

**`handleSortChange`** (line 179): Delete function. Change `onSortChange={handleSortChange}` to:

```typescript
onSortChange={(value) => workspace.actions.setSort(value as SortFilter)}
```

**`handleAmenityToggle`** (line 183): Delete function. Change to:

```typescript
onAmenityToggle={(value, checked) => {
    workspace.actions.setSelectedAmenities(prev =>
        checked ? Array.from(new Set([...prev, value])) : prev.filter(v => v !== value)
    )
}}
```

**`handleTransitToggle`** (line 195): Delete function. Same pattern as amenity toggle, using `setSelectedTransitFilters`.

**`handleExclusionToggle`** (line 207): Delete function. Same pattern, using `setSelectedExclusionFilters`.

**`handleSaveFilters`** (line 310): Delete function. Change `onSaveFilters={handleSaveFilters}` to:

```typescript
onSaveFilters={() => {
    workspace.actions.saveFilters()
    toast.success("Filter set saved locally.")
}}
```

**`handleRecenter`** (line 320): Delete function. Change `onRecenter={handleRecenter}` to:

```typescript
onRecenter={() => {
    if (!selectedApartment) return
    toast.success(`Centered on ${selectedApartment.addressInput}`)
}}
```

**`handleTogglePins`** (line 325): Delete function. Change `onTogglePins={handleTogglePins}` to:

```typescript
onTogglePins={() => {
    setPinsVisible(current => !current)
    toast.success(pinsVisible ? "Pins hidden." : "Pins shown.")
}}
```

### Handlers WITH telemetry (replace pushFlowEvent with track, then inline)

**`handleSearchQueryChange`** (line 141): Delete function. Change `onSearchQueryChange={handleSearchQueryChange}` to:

```typescript
onSearchQueryChange={(value) => {
    workspace.actions.setSearchQuery(value)
    if (value.trim()) {
        track("viewport_search", `search: ${value.slice(0, 80)}`)
    }
}}
```

**`handleBedroomsChange`** (line 155): Delete function. Change to:

```typescript
onBedroomsChange={(value) => {
    workspace.actions.setBedrooms(value)
    if (value !== "all") {
        track("viewport_search", `bedrooms: ${value}`)
    }
}}
```

**`handlePriceRangeChange`** (line 168): Delete function. Change to:

```typescript
onPriceRangeChange={(value) => {
    workspace.actions.setPriceRange(value)
    track("viewport_search", `price: $${value[0]}-$${value[1]}`)
}}
```

**`handleSelectApartment`** (line 219): Delete function. Change `onSelect={handleSelectApartment}` to `onSelect={...}`. Also replace ALL `onSelectApartment={handleSelectApartment}` references (at lines ~403, ~527, ~606, ~685 — MapViewport ×3, CompareSheet ×1) with the same inline arrow function:

```typescript
onSelect={(id) => {
    setSelectedId(id)
    if (id !== null) {
        track("apartment_focus_changed", `selected apartment ${id}`)
    }
}}
```

### Handler NOT inlined (has extra logic beyond pass-through)

**`handleApartmentSheetOpenChange`** (line 286): This handler manages focus restoration. Do NOT inline. It has no telemetry and never gets `track()` added to it.

**`handleCompareSelectedIdsChange`** (line 234): Has `limitCompareSelection` normalization + telemetry. Keep as handler, replace `pushFlowEvent` with `track()` only.

**`handleCompareOpenChange`** (line 248): Keep as handler, replace `pushFlowEvent` with `track()` only.

---

## STEP 4: Clean up

### Step 4a: Remove `pushFlowEvent` function (lines 134-140)

Delete the entire `function pushFlowEvent(...)` declaration.

### Step 4b: Remove dead handler declarations

Delete these function declarations:

- `handleSearchQueryChange` (line 141)
- `handleBedroomsChange` (line 155)
- `handlePriceRangeChange` (line 168)
- `handleSortChange` (line 179)
- `handleAmenityToggle` (line 183)
- `handleTransitToggle` (line 195)
- `handleExclusionToggle` (line 207)
- `handleSelectApartment` (line 219)
- `handleSaveFilters` (line 310)
- `handleRecenter` (line 320)
- `handleTogglePins` (line 325)

### Step 4c: Remove dead imports

- Remove `import { generateRequestId } from "@/api/request-id"` — ONLY if `generateRequestId` has no other callers in `App.tsx` after removing `pushFlowEvent`. (It should have none — all callers were in `pushFlowEvent`.)
- Remove `import { useFaro } from "@/observability/faro.context"` — ONLY if `useFaro` has no other callers. (It's still used by `workspace` hook handler — check before removing.)
- Remove `import type { FaroInstance }` if unused (was only for `pushFlowEvent` parameter — the hook imports its own).

**Verify**: `npx tsc --noEmit` compiles from `frontend-v2/`. `npm run build` succeeds.

---

## STEP 5: Verification

```bash
cd frontend-v2
npx tsc --noEmit
npm run build
```

All must pass. Telemetry event names, flow_name, and payload shapes must be identical to before the refactor.
