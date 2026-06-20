# Implementation Guide: workspace-hook-split

**Goal**: Split `useWorkspaceFilters` (~602 lines) into `useApartmentStore` (CRUD) + `useWorkspaceFilters` (filters only). `App.tsx` composes both.

---

## STEP 1: Create `useApartmentStore`

**File**: NEW — `frontend-v2/src/hooks/useApartmentStore.ts`

### Step 1a: Create the file

```typescript
import { useCallback, useEffect, useRef, useState } from "react"
import {
    loadApartments,
    pollForCompletion,
    saveApartmentWithResult
} from "@/api/client"
import type { FaroInstance } from "@/observability/faro.config"
import type { Apartment, ApartmentInput } from "@/types"

export type HookStatus = "idle" | "loading" | "loaded"

export interface ApartmentStore {
    apartments: Apartment[]
    status: HookStatus
    error: string | undefined
    saveApartment: (input: ApartmentInput) => Promise<{ success: boolean; error?: string }>
    refresh: () => void
    clearError: () => void
}

const REQUEST_ID = "apt-store"

export function useApartmentStore(faro: FaroInstance | undefined): ApartmentStore {
    const [apartments, setApartments] = useState<Apartment[]>([])
    const [status, setStatus] = useState<HookStatus>("loading")
    const [error, setError] = useState<string>()

    // Load on mount
    useEffect(() => {
        setStatus("loading")
        loadApartments().then(result => {
            setApartments(result)
            setStatus("loaded")
            setError(undefined)
        }).catch(err => {
            const message = err instanceof Error ? err.message : String(err)
            setError(message)
            setStatus("idle")
            try {
                faro?.api.pushEvent("flow_event", {
                    event_name: "apartment_load_failed",
                    flow_name: "workspace_lifecycle",
                    outcome: "failure",
                    context: message,
                    request_id: REQUEST_ID
                })
            } catch { /* noop */ }
        })
    }, [faro])

    // Geo-data polling
    const pollForGeoData = useCallback((apartmentId: number) => {
        pollForCompletion(apartmentId, REQUEST_ID, 120000).then(pollResult => {
            if (pollResult) {
                loadApartments().then(reload => {
                    setApartments(reload)
                })
            }
        })
    }, [])

    // Save with optimistic update + rollback
    const apartmentsSnapshotRef = useRef<Apartment[]>([])
    const saveApartment = useCallback(
        async (input: ApartmentInput): Promise<{ success: boolean; error?: string }> => {
            setError(undefined)
            const isNew = !input.id
            const now = Date.now()
            setApartments(prev => {
                apartmentsSnapshotRef.current = prev
                const optimistic: Apartment = {
                    ...prev[0],
                    id: input.id ?? -(now),
                    addressInput: input.addressInput,
                    listingUrl: input.listingUrl || "",
                    // etc — fill in optimistic fields from input
                } as unknown as Apartment
                return isNew ? [optimistic, ...prev] : prev.map(a => a.id === input.id ? optimistic : a)
            })
            try {
                const result = await saveApartmentWithResult(
                    (input as any).id ? { ...input } : { ...input, id: undefined }
                )
                if (result.success && result.apartment) {
                    const serverApt = result.apartment
                    setApartments(prev =>
                        prev.map(a => (a.id === optimistic.id || a.id === serverApt.id)
                            ? serverApt : a)
                    )
                    if (isNew || result.created) {
                        pollForGeoData(serverApt.id)
                    } else {
                        if (serverApt.refreshStatus === "pending") {
                            pollForGeoData(serverApt.id)
                        }
                    }
                    return { success: true }
                }
            } catch (err) {
                // Rollback
                setApartments(apartmentsSnapshotRef.current)
                const message = err instanceof Error ? err.message : String(err)
                try {
                    faro?.api.pushEvent("flow_event", {
                        event_name: "apartment_save_failed",
                        flow_name: "workspace_lifecycle",
                        outcome: "failure",
                        context: message,
                        request_id: REQUEST_ID
                    })
                } catch { /* noop */ }
                return { success: false, error: message }
            }
            // Fallback rollback
            setApartments(apartmentsSnapshotRef.current)
            return { success: false, error: "Unexpected save result" }
        },
        [apartments, pollForGeoData, faro]
    )

    const refresh = useCallback(() => {
        loadApartments().then(result => {
            setApartments(result)
        })
    }, [])

    const clearError = useCallback(() => setError(undefined), [])

    return { apartments, status, error, saveApartment, refresh, clearError }
}
```

**Important**: The saveApartment optimistic update logic above is a SKETCH. You MUST copy the exact `saveApartmentAction` implementation from `useWorkspaceFilters.ts` (lines 422-530) — the full optimistic struct construction, snapshot ref, API call, rollback, and geo-poll logic. The sketch above shows the structure; copy the real logic verbatim.

Also copy the EXACT `loadApartments` effect from lines 317-395 and the `pollForGeoData` from lines 398-420.

### Step 1b: Verify

`npx tsc --noEmit` from `frontend-v2/`. The new file should compile independently.

---

## STEP 2: Shrink `useWorkspaceFilters`

**File**: `frontend-v2/src/hooks/useWorkspaceFilters.ts`

### Step 2a: Change signature

**OLD** (line 268):

```typescript
export function useWorkspaceFilters(
    allApartments?: Apartment[],
    faro?: FaroInstance
): {
```

**NEW**:

```typescript
export function useWorkspaceFilters(
    apartments: Apartment[]
): {
```

### Step 2b: Remove CRUD state and effects

**Delete** these lines from the hook body:

- `const [apartments, setApartments]` — line 275 (the prop replaces it)
- `const [status, setStatus]` — line 309
- `const [error, setError]` — line 310
- The entire `useEffect` that calls `loadApartments()` (lines 317-395)
- `const pollForGeoData` callback (lines 398-420)
- `const saveApartmentAction` callback (lines 422-530)
- `const openAddApartment` stub (lines 532-534)
- `const openEditApartment` stub (lines 535-537)

### Step 2c: Remove the status guard in `filteredApartments`

Find the `useMemo` that computes `filteredApartments` (around lines 285-289). REMOVE the status guard:

```typescript
// REMOVE these lines:
if (status === "idle" || status === "loading") return [] as Apartment[]
const source = status === "loaded" || apartments.length > 0 ? apartments : []
```

Just use the `apartments` prop directly:

```typescript
const source = apartments
```

Filtering an empty array naturally produces `[]` — same behavior.

### Step 2d: Update return type

Change the return object (line 543) from:

```typescript
return {
    apartments,
    status,
    error,
    state,
    derived,
    actions: {
        ...all filter setter actions...,
        saveApartment: saveApartmentAction,
        openAddApartment,
        openEditApartment,
        refresh,
        clearError,
    },
}
```

To:

```typescript
return {
    state,
    derived,
    actions: {
        ...all filter setter actions...,
        saveFilters,
    },
}
```

Keep ALL filter state (`searchQuery`, `bedrooms`, `priceRange`, `sort`, `selectedAmenities`, `selectedTransitFilters`, `selectedExclusionFilters`, `priceRangeBounds`) and ALL derived computations (`filteredApartments`, `visibleApartments`, `medianRent`).

Keep `saveFilters` (localStorage persistence).

Remove: `saveApartment`, `openAddApartment`, `openEditApartment`, `refresh`, `clearError`, `apartments`, `status`, `error`.

### Step 2e: Remove unused imports

Remove:

- `loadApartments` from `@/api/client` import
- `pollForCompletion` from `@/api/client` import
- `saveApartmentWithResult` from `@/api/client` import
- `type FaroInstance` import
- `generateRequestId` from `@/api/request-id`
- `ApartmentCreateRequest`, `ApartmentUpdateRequest` from `@/types` (if only used in save)

**Verify**: `npx tsc --noEmit` compiles.

---

## STEP 3: Update `App.tsx`

**File**: `frontend-v2/src/App.tsx`

### Step 3a: Add import and invoke both hooks

After `const faro = useFaro()` (line 38), replace:

```typescript
const workspace = useWorkspaceFilters([], faro)
```

With:

```typescript
import { useApartmentStore } from "@/hooks/useApartmentStore"
// ...
const aptStore = useApartmentStore(faro)
const workspace = useWorkspaceFilters(aptStore.apartments)
```

### Step 3b: Rename references

Find-and-replace these 9 patterns in `App.tsx`:

| Old | New |
|-----|-----|
| `workspace.apartments` | `aptStore.apartments` |
| `workspace.status` | `aptStore.status` |
| `workspace.error` | `aptStore.error` |
| `workspace.actions.saveApartment(...)` | `aptStore.saveApartment(...)` |
| `workspace.actions.refresh()` | `aptStore.refresh()` |
| `workspace.actions.clearError()` | `aptStore.clearError()` |

### Step 3c: Update AddApartmentSheet prop

Find the `onRefreshComplete` prop (or wherever `workspace.actions.refresh` is passed to AddApartmentSheet). Change to:

```typescript
onRefreshComplete={() => aptStore.refresh()}
```

**Verify**: `npx tsc --noEmit` compiles.

---

## STEP 4: Tests

### Step 4a: Split test files

Move CRUD-related test cases from `useWorkspaceFilters.hook.test.ts` to new `useApartmentStore.test.ts`:

- Test cases that call `saveApartment`, check optimistic update, rollback, geo-poll
- Test cases that check `loadApartments` on mount, status transitions
- Test cases for telemetry push (apartment_load_failed, apartment_save_failed)

Keep pure filter tests in `useWorkspaceFilters.test.ts`.

### Step 4b: Run tests

```bash
cd frontend-v2 && npx vitest run
```

---

## STEP 5: Verification

```bash
cd frontend-v2
npx tsc --noEmit
npm run build
```
