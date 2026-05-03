import { get, set } from "idb-keyval"
import { demoApartments } from "./data"
import type {
    Apartment,
    BatchRefreshResponse,
    Preferences,
    RefreshDomain,
    RefreshResultItem
} from "./types"

const storageKey = "nycmetrostay.frontend.apartments"
const apartmentSnapshotKey = "nycmetrostay.frontend.apartments.snapshot"
const preferencesStorageKey = "nycmetrostay.frontend.preferences"

export type DataSource = "api" | "demo"
export type ApartmentSourceState = "api" | "cache" | "demo"
export type TelemetryOutcome = "success" | "fallback" | "failure" | "dropped"
export type TelemetryFlowName =
    | "apartment_load"
    | "apartment_save"
    | "refresh"
    | "preferences_save"
    | "map_refresh"
    | "workspace_interaction"
    | "external_handoff"
    | "runtime_error"

export interface OperationalTelemetryEvent {
    event_name: string
    flow_name: TelemetryFlowName
    outcome: TelemetryOutcome
    request_id?: string | null
    context?: Record<string, string | number | boolean | null>
    summary?: string
}

interface OperationalFlowContext {
    flow_name: TelemetryFlowName
    request_id?: string | null
}

let activeFlowContext: OperationalFlowContext | null = null

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T
}

function hasWindow(): boolean {
    return typeof window !== "undefined"
}

function hasStorage(): boolean {
    return (
        hasWindow() &&
        typeof window.localStorage?.getItem === "function" &&
        typeof window.localStorage?.setItem === "function"
    )
}

function readRequestId(response: Response): string | null {
    return response.headers.get("X-Request-Id")
}

function readVendorEnrichmentEnabled(response: Response): boolean {
    return response.headers.get("X-Vendor-Enrichment-Enabled") === "true"
}

function summarizeError(error: unknown): string {
    if (error instanceof Error && error.message) {
        return error.message
    }
    if (typeof error === "string" && error.length > 0) {
        return error
    }
    return "Unknown error"
}

function buildTelemetryPayload(
    event: OperationalTelemetryEvent
): Record<
    string,
    | string
    | number
    | boolean
    | Record<string, string | number | boolean | null>
    | null
> {
    const payload: Record<
        string,
        | string
        | number
        | boolean
        | Record<string, string | number | boolean | null>
        | null
    > = {
        event_name: event.event_name,
        flow_name: event.flow_name,
        outcome: event.outcome
    }

    if (event.request_id != null) {
        payload.request_id = event.request_id
    }
    if (event.context != null) {
        payload.context = JSON.stringify(event.context)
    }
    if (event.summary != null) {
        payload.summary = event.summary
    }

    return payload
}

export function setOperationalFlowContext(
    context: OperationalFlowContext | null
): void {
    activeFlowContext = context
}

export function getOperationalFlowContext(): OperationalFlowContext | null {
    return activeFlowContext == null ? null : { ...activeFlowContext }
}

export function emitOperationalTelemetry(
    event: OperationalTelemetryEvent
): void {
    if (!hasWindow()) {
        return
    }

    void fetch("/api/telemetry", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(buildTelemetryPayload(event)),
        keepalive: true
    }).catch(() => {
        // Telemetry transport is best-effort and must never recurse.
    })
}

export function emitWorkspaceInteractionTelemetry(
    event_name: string,
    context: Record<string, string | number | boolean | null>
): void {
    emitOperationalTelemetry({
        event_name,
        flow_name: "workspace_interaction",
        outcome: "success",
        context
    })
}

export function emitExternalHandoffTelemetry(
    event_name: string,
    context: Record<string, string | number | boolean | null>
): void {
    emitOperationalTelemetry({
        event_name,
        flow_name: "external_handoff",
        outcome: "success",
        context
    })
}

export function emitRuntimeErrorTelemetry(error: unknown): void {
    const flowContext = getOperationalFlowContext()
    emitOperationalTelemetry({
        event_name: "runtime_error",
        flow_name: "runtime_error",
        outcome: "failure",
        request_id: flowContext?.request_id ?? null,
        context: {
            active_flow: flowContext?.flow_name ?? null,
            failure_class:
                error instanceof Error && error.name
                    ? error.name
                    : typeof error === "string"
                      ? "string"
                      : "unknown"
        },
        summary: summarizeError(error)
    })
}

export function installOperationalTelemetryCapture(): () => void {
    if (!hasWindow()) {
        return () => {}
    }

    const handleError = (event: Event) => {
        const errorEvent = event as ErrorEvent
        emitRuntimeErrorTelemetry(errorEvent.error ?? errorEvent.message)
    }

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
        const flowContext = getOperationalFlowContext()
        emitOperationalTelemetry({
            event_name: "runtime_error",
            flow_name: "runtime_error",
            outcome: "failure",
            request_id: flowContext?.request_id ?? null,
            context: {
                active_flow: flowContext?.flow_name ?? null,
                failure_class: "unhandledrejection"
            },
            summary: summarizeError(event.reason)
        })
    }

    window.addEventListener("error", handleError)
    window.addEventListener("unhandledrejection", handleUnhandledRejection)

    return () => {
        window.removeEventListener("error", handleError)
        window.removeEventListener(
            "unhandledrejection",
            handleUnhandledRejection
        )
    }
}

async function loadApartmentSnapshot(): Promise<Apartment[] | null> {
    try {
        const snapshot = await get<Apartment[]>(apartmentSnapshotKey)
        return Array.isArray(snapshot) ? clone(snapshot) : null
    } catch {
        return null
    }
}

async function persistApartmentSnapshot(
    apartments: Apartment[]
): Promise<void> {
    try {
        await set(apartmentSnapshotKey, clone(apartments))
    } catch {
        // Ignore IndexedDB write failures and keep the in-memory request flow moving.
    }

    persistFallbackApartments(apartments)
}

function loadFallbackApartmentsWithState(): {
    apartments: Apartment[]
    sourceState: ApartmentSourceState
} {
    if (!hasStorage()) {
        return { apartments: clone(demoApartments), sourceState: "demo" }
    }

    const saved = window.localStorage.getItem(storageKey)
    if (!saved) {
        return { apartments: clone(demoApartments), sourceState: "demo" }
    }

    try {
        const parsed = JSON.parse(saved) as unknown
        if (Array.isArray(parsed)) {
            return { apartments: parsed, sourceState: "cache" }
        }
        return { apartments: clone(demoApartments), sourceState: "demo" }
    } catch {
        return { apartments: clone(demoApartments), sourceState: "demo" }
    }
}

export function loadFallbackApartments(): Apartment[] {
    return loadFallbackApartmentsWithState().apartments
}

export function persistFallbackApartments(apartments: Apartment[]): void {
    if (!hasStorage()) {
        return
    }

    window.localStorage.setItem(storageKey, JSON.stringify(apartments))
}

export async function loadApartments(): Promise<{
    apartments: Apartment[]
    source: DataSource
    sourceState: ApartmentSourceState
    requestId: string | null
    vendorEnrichmentEnabled: boolean
}> {
    const snapshot = await loadApartmentSnapshot()
    if (snapshot != null) {
        persistFallbackApartments(snapshot)
        return {
            apartments: snapshot,
            source: "demo",
            sourceState: "cache",
            requestId: null,
            vendorEnrichmentEnabled: false
        }
    }

    let requestId: string | null = null
    try {
        const response = await fetch("/api/apartments")
        requestId = readRequestId(response)
        if (!response.ok) {
            throw new Error("Failed to load apartments")
        }

        const payload = (await response.json()) as { data: Apartment[] | null }
        if (!Array.isArray(payload.data)) {
            throw new Error("API returned non-array apartments")
        }
        await persistApartmentSnapshot(payload.data)
        return {
            apartments: payload.data,
            source: "api",
            sourceState: "api",
            requestId,
            vendorEnrichmentEnabled: readVendorEnrichmentEnabled(response)
        }
    } catch {
        const { apartments, sourceState } = loadFallbackApartmentsWithState()
        await persistApartmentSnapshot(apartments)
        return {
            apartments,
            source: "demo",
            sourceState,
            requestId,
            vendorEnrichmentEnabled: false
        }
    }
}

export async function saveApartment(
    apartment: Apartment,
    isNew: boolean
): Promise<{
    apartment: Apartment
    source: DataSource
    sourceState: ApartmentSourceState
    requestId: string | null
    vendorEnrichmentEnabled: boolean
}> {
    let requestId: string | null = null
    try {
        const response = await fetch(
            isNew ? "/api/apartments" : `/api/apartments/${apartment.id}`,
            {
                method: isNew ? "POST" : "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(apartment)
            }
        )
        requestId = readRequestId(response)

        if (!response.ok) {
            throw new Error("Failed to save apartment")
        }

        const payload = (await response.json()) as { data: Apartment }
        return {
            apartment: payload.data,
            source: "api",
            sourceState: "api",
            requestId,
            vendorEnrichmentEnabled: readVendorEnrichmentEnabled(response)
        }
    } catch {
        // Fallback to the cached snapshot with the submitted apartment.
        const { apartments: allApartments, sourceState } =
            loadFallbackApartmentsWithState()
        if (isNew) {
            allApartments.push(apartment)
        } else {
            const idx = allApartments.findIndex(a => a.id === apartment.id)
            if (idx !== -1) {
                allApartments[idx] = apartment
            } else {
                allApartments.push(apartment)
            }
        }
        await persistApartmentSnapshot(allApartments)
        return {
            apartment,
            source: "demo",
            sourceState,
            requestId,
            vendorEnrichmentEnabled: false
        }
    }
}

export async function refreshApartments(
    apartmentIds: number[],
    domains: RefreshDomain[]
): Promise<{
    results?: RefreshResultItem[]
    apartments: Apartment[]
    source: DataSource
    sourceState: ApartmentSourceState
    requestId: string | null
    vendorEnrichmentEnabled: boolean
}> {
    let requestId: string | null = null
    try {
        const response = await fetch(
            apartmentIds.length === 1
                ? `/api/apartments/${apartmentIds[0]}/refresh`
                : "/api/apartments/refresh",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(
                    apartmentIds.length === 1
                        ? { domains }
                        : {
                              apartmentIds,
                              domains
                          }
                )
            }
        )
        requestId = readRequestId(response)

        if (!response.ok) {
            throw new Error("Failed to refresh apartments")
        }

        // Batch endpoint returns per-item results with success/failure status.
        if (apartmentIds.length > 1) {
            const payload = (await response.json()) as {
                data: BatchRefreshResponse
            }
            const results = payload.data.results ?? []
            return {
                results,
                apartments: results
                    .filter(
                        (
                            r
                        ): r is RefreshResultItem & {
                            success: true
                            apartment: Apartment
                        } => r.success
                    )
                    .map(r => r.apartment),
                source: "api",
                sourceState: "api",
                requestId,
                vendorEnrichmentEnabled: readVendorEnrichmentEnabled(response)
            }
        }

        // Single-apartment endpoint still returns flat Apartment.
        const payload = (await response.json()) as {
            data: Apartment | Apartment[]
        }
        if (Array.isArray(payload.data)) {
            return {
                apartments: payload.data,
                source: "api",
                sourceState: "api",
                requestId,
                vendorEnrichmentEnabled: readVendorEnrichmentEnabled(response)
            }
        }

        return {
            apartments: [payload.data],
            source: "api",
            sourceState: "api",
            requestId,
            vendorEnrichmentEnabled: readVendorEnrichmentEnabled(response)
        }
    } catch {
        // Fallback: update timestamps in the cached snapshot and return current data.
        const { apartments: allApartments, sourceState } =
            loadFallbackApartmentsWithState()
        const now = new Date().toISOString()
        for (const id of apartmentIds) {
            const apt = allApartments.find(a => a.id === id)
            if (apt) {
                for (const domain of domains) {
                    switch (domain) {
                        case "vendor":
                            apt.vendorRefreshedAt = now
                            break
                        case "geocode":
                            apt.geocodedAt = now
                            break
                        case "commute":
                            apt.commuteRefreshedAt = now
                            break
                        case "subway":
                            apt.subwayRefreshedAt = now
                            break
                        case "poi":
                            apt.poiRefreshedAt = now
                            break
                    }
                }
            }
        }
        await persistApartmentSnapshot(allApartments)
        return {
            apartments: allApartments,
            source: "demo",
            sourceState,
            requestId,
            vendorEnrichmentEnabled: false
        }
    }
}

export const defaultPreferences: Preferences = {
    budgetMin: 2500,
    budgetMax: 4000,
    squareFeetMin: 600,
    squareFeetIdeal: 1000,
    bedroomsMin: 2,
    bedroomsMax: 3,
    bathroomsMin: 1.5,
    bathroomsMax: 2,
    elevatorImportance: "must_have",
    laundryImportance: "nice_to_have",
    laundryInUnitPreferred: true,
    doormanImportance: "dont_care",
    liveInSuperImportance: "dont_care",
    dishwasherImportance: "nice_to_have",
    poiRadiusMiles: 1,
    commuteDestination: "",
    commuteArriveByHour: 9,
    commuteArriveByMinute: 0
}

export function loadFallbackPreferences(): Preferences {
    if (!hasStorage()) {
        return clone(defaultPreferences)
    }
    const saved = window.localStorage.getItem(preferencesStorageKey)
    if (!saved) {
        return clone(defaultPreferences)
    }
    try {
        return { ...defaultPreferences, ...(JSON.parse(saved) as Preferences) }
    } catch {
        return clone(defaultPreferences)
    }
}

export function persistFallbackPreferences(preferences: Preferences): void {
    if (!hasStorage()) {
        return
    }
    window.localStorage.setItem(
        preferencesStorageKey,
        JSON.stringify(preferences)
    )
}

export async function loadPreferences(): Promise<{
    preferences: Preferences
    source: DataSource
    requestId: string | null
}> {
    let requestId: string | null = null
    try {
        const response = await fetch("/api/preferences")
        requestId = readRequestId(response)
        if (!response.ok) {
            throw new Error("Failed to load preferences")
        }
        const payload = (await response.json()) as { data: Preferences }
        persistFallbackPreferences(payload.data)
        return { preferences: payload.data, source: "api", requestId }
    } catch {
        const preferences = loadFallbackPreferences()
        persistFallbackPreferences(preferences)
        return { preferences, source: "demo", requestId }
    }
}

export async function savePreferences(preferences: Preferences): Promise<{
    preferences: Preferences
    source: DataSource
    requestId: string | null
}> {
    let requestId: string | null = null
    try {
        const response = await fetch("/api/preferences", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(preferences)
        })
        requestId = readRequestId(response)
        if (!response.ok) {
            throw new Error("Failed to save preferences")
        }
        const payload = (await response.json()) as { data: Preferences }
        persistFallbackPreferences(payload.data)
        return { preferences: payload.data, source: "api", requestId }
    } catch {
        persistFallbackPreferences(preferences)
        return { preferences, source: "demo", requestId }
    }
}
