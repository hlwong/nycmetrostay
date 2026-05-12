// =============================================================================
// Typed API client wrapping Go backend REST endpoints.
// All responses are unwrapped from { "data": ... } envelopes.
// Uses native fetch() — zero external dependencies.
// =============================================================================

import { generateRequestId } from "@/api/request-id"
import {
    readSavedApartments as _readSaved,
    saveAsDemoData as _saveAsDemo
} from "@/data/mock-apartments"
import type {
    Apartment,
    ApartmentCreateRequest,
    ApartmentUpdateRequest,
    MapDataResponse,
    RefreshRequest,
    ReviewUpdateRequest,
    Scoring,
    WorkflowStatus
} from "@/types"

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"

// --- Error types ---

export interface APIError {
    message: string
    status?: number | null // null for network-level failures
}

function classifyFetchError(response: Response, originalBody?: string): never {
    let message = `HTTP ${response.status}`
    if (originalBody) {
        try {
            const parsed = JSON.parse(originalBody)
            message = parsed.message ?? parsed.error ?? message
        } catch {
            message = `${message}: ${originalBody.slice(0, 200)}`
        }
    }
    throw { message, status: response.status } as APIError
}

// --- Request context wrapper ---

export interface RequestContext<T> {
    data: T
    requestId: string
}

// --- Base fetch helper ---

async function fetchJSON<T>(
    url: string,
    options?: RequestInit & { signal?: AbortSignal }
): Promise<RequestContext<T>> {
    const requestId = generateRequestId()
    const headers = new Headers(options?.headers)
    headers.set("X-Request-Id", requestId)

    try {
        const response = await fetch(url, {
            ...options,
            headers
        })
        if (!response.ok) {
            let bodyText: string | undefined
            try {
                bodyText = await response.text()
            } catch {
                /* empty */
            }
            classifyFetchError(response, bodyText)
        }

        // Unwrap { "data": ... } envelope for non-204 responses
        if (response.status === 204 || response.body === null) {
            return { data: undefined as unknown as T, requestId }
        }

        const json = (await response.json()) as APIEnvelope<T>
        return { data: json.data, requestId }
    } catch (error) {
        // If it's already an APIError, rethrow unchanged
        if (error && typeof error === "object" && "message" in error) {
            throw error
        }

        // Network-level failure (DNS error, connection refused, etc.)
        const networkError: APIError = {
            message: "Network error",
            status: null
        }
        if (error instanceof Error) {
            networkError.message = error.message
        }
        throw networkError
    }
}

// --- Internal type for envelope unwrapping ---

interface APIEnvelope<T> {
    data: T
}

// =============================================================================
// Apartment endpoints
// =============================================================================

/** Fetch all apartments from the backend. */
export async function fetchApartments(
    signal?: AbortSignal
): Promise<RequestContext<Apartment[]>> {
    return fetchJSON<Apartment[]>(`${BASE_URL}/api/apartments`, { signal })
}

/** Fetch a single apartment by ID. */
export async function getApartment(
    id: number,
    signal?: AbortSignal
): Promise<RequestContext<Apartment>> {
    return fetchJSON<Apartment>(`${BASE_URL}/api/apartments/${id}`, { signal })
}

/** Create or update an apartment. POST when isNew=true; PATCH with ID otherwise. */
export async function saveApartment(
    body: ApartmentCreateRequest | ApartmentUpdateRequest,
    isNew = false,
    id?: number,
    signal?: AbortSignal
): Promise<RequestContext<Apartment>> {
    if (isNew) {
        return fetchJSON<Apartment>(`${BASE_URL}/api/apartments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal
        })
    }

    return fetchJSON<Apartment>(`${BASE_URL}/api/apartments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal
    })
}

/** Review an apartment (ratings + workflow status). */
export async function reviewApartment(
    id: number,
    body: ReviewUpdateRequest,
    signal?: AbortSignal
): Promise<RequestContext<Apartment>> {
    return fetchJSON<Apartment>(`${BASE_URL}/api/apartments/${id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal
    })
}

/** Refresh derived data for a single apartment (vendor, geocode, commute, etc.). */
export async function refreshApartment(
    id: number,
    domains: RefreshRequest["domains"],
    signal?: AbortSignal,
    force?: boolean
): Promise<{ accepted: boolean; conflict?: boolean; requestId: string }> {
    const requestId = generateRequestId()
    const url = `${BASE_URL}/api/apartments/${id}/refresh`
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Request-Id": requestId
        },
        body: JSON.stringify({ domains, force }),
        signal
    })

    if (response.status === 409) {
        return { accepted: false, conflict: true, requestId }
    }

    if (!response.ok) {
        let bodyText: string | undefined
        try {
            bodyText = await response.text()
        } catch {
            /* empty */
        }
        classifyFetchError(response, bodyText)
    }

    return { accepted: true, requestId }
}

/** Refresh derived data for multiple apartments in batch. */
export async function refreshBatch(
    ids: number[],
    domains: RefreshRequest["domains"],
    signal?: AbortSignal
): Promise<{ accepted: boolean; requestId: string }> {
    const requestId = generateRequestId()
    const response = await fetch(`${BASE_URL}/api/apartments/refresh`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Request-Id": requestId
        },
        body: JSON.stringify({ apartmentIds: ids, domains }),
        signal
    })

    if (!response.ok) {
        let bodyText: string | undefined
        try {
            bodyText = await response.text()
        } catch {
            /* empty */
        }
        classifyFetchError(response, bodyText)
    }

    return { accepted: true, requestId }
}

const POLL_INTERVAL_MS = 2000

export interface PollResult {
    status: "completed" | "failed" | "timeout" | "aborted"
}

/**
 * Poll GET /api/apartments/{id}/status every 2s until refresh is no longer pending.
 * Accepts an AbortSignal for component lifecycle cleanup.
 * Reuses the provided requestId from the initiating refresh call.
 */
export async function pollForCompletion(
    apartmentId: number,
    requestId: string,
    timeoutMs = 60000,
    signal?: AbortSignal
): Promise<PollResult> {
    const deadline = Date.now() + timeoutMs

    while (Date.now() < deadline) {
        if (signal?.aborted) {
            return { status: "aborted" }
        }

        try {
            const data = await fetchJSON<{
                id: number
                refresh_status: string
            }>(`${BASE_URL}/api/apartments/${apartmentId}/status`, {
                signal,
                headers: { "X-Request-Id": requestId }
            })

            if (data.data.refresh_status === "completed") {
                return { status: "completed" }
            }
            if (data.data.refresh_status === "failed") {
                return { status: "failed" }
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                return { status: "aborted" }
            }
            // Network errors during polling are transient — continue
        }

        await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS))
    }

    // Timeout: one final status check to distinguish failed from still pending
    try {
        const data = await fetchJSON<{
            id: number
            refresh_status: string
        }>(`${BASE_URL}/api/apartments/${apartmentId}/status`, {
            signal,
            headers: { "X-Request-Id": requestId }
        })

        if (data.data.refresh_status === "failed") {
            return { status: "failed" }
        }
    } catch {
        // Final check failed — treat as timeout
    }

    return { status: "timeout" }
}

export { POLL_INTERVAL_MS }

/** Fetch map viewport data (POI points + route polylines for visible apartments). */
export async function fetchMapData(
    signal?: AbortSignal
): Promise<RequestContext<MapDataResponse>> {
    return fetchJSON<MapDataResponse>(`${BASE_URL}/api/map-data`, { signal })
}

// =============================================================================
// Scoring endpoints
// =============================================================================

/** Load saved scoring config from the backend. */
export async function loadScoring(
    signal?: AbortSignal
): Promise<RequestContext<Scoring>> {
    return fetchJSON<Scoring>(`${BASE_URL}/api/scoring`, {
        method: "GET",
        signal
    })
}

/** Save scoring config to the backend. */
export async function saveScoring(
    prefs: Scoring,
    signal?: AbortSignal
): Promise<void> {
    await fetchJSON<unknown>(`${BASE_URL}/api/scoring`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
        signal
    })
}

// =============================================================================
// Telemetry endpoint
// =============================================================================

/**
 * Send a telemetry event to the backend.
 * @deprecated Use `faro.api.pushEvent("flow_event", { ... })` instead.
 * This function will be removed in a future release.
 */
export async function sendTelemetry(
    event: Record<string, unknown>,
    signal?: AbortSignal
): Promise<void> {
    if (import.meta.env.DEV) {
        // biome-ignore lint/suspicious/noConsole: intentional deprecation warning
        console.warn(
            "sendTelemetry is deprecated. Use faro.api.pushEvent('flow_event', { ... }) instead."
        )
    }
    await fetchJSON<unknown>(`${BASE_URL}/api/telemetry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
        signal
    })
}

/** Soft-delete an apartment by setting its workflow status to "deleted". */
export async function softDeleteApartment(
    id: number,
    signal?: AbortSignal
): Promise<Apartment> {
    const result = await saveApartment(
        { workflowStatus: "deleted" as WorkflowStatus },
        false,
        id,
        signal
    )
    return result.data
}

// =============================================================================
// Composite load functions (with fallback behavior)
// =============================================================================

/** Load apartments from API; fall back to localStorage demo data on failure. */
export async function loadApartments(signal?: AbortSignal): Promise<{
    apartments: Apartment[]
    source: "api" | "demo"
    requestId: string
}> {
    try {
        const result = await fetchApartments(signal)
        // Secondary cache: persist API response to localStorage for offline use
        _saveAsDemo(
            result.data as unknown[] as Parameters<typeof _saveAsDemo>[0]
        )
        return {
            apartments: result.data,
            source: "api",
            requestId: result.requestId
        }
    } catch {
        // Fallback to demo data from localStorage
        const fallback = _readSaved()
        return {
            apartments: fallback as unknown as Apartment[],
            source: "demo",
            requestId: generateRequestId()
        }
    }
}

/** Load scoring config with merge-defaults + localStorage fallback. */
export async function loadScoringWithFallback(
    signal?: AbortSignal
): Promise<{ scoring: Scoring; source: "api" | "local" }> {
    try {
        const result = await loadScoring(signal)
        return { scoring: result.data, source: "api" }
    } catch {
        return { scoring: getDefaultScoring(), source: "local" }
    }
}

/** Save apartment mutation with rollback support. Returns { apartment, source, requestId }. */
export async function saveApartmentWithResult(
    body: ApartmentCreateRequest | ApartmentUpdateRequest,
    isNew = false,
    id?: number,
    signal?: AbortSignal
): Promise<{
    apartment: Apartment
    source: "api" | "demo"
    requestId: string
}> {
    try {
        const result = await saveApartment(body, isNew, id, signal)
        return {
            apartment: result.data,
            source: "api",
            requestId: result.requestId
        }
    } catch {
        // Return the optimistic copy for caller to decide rollback
        return {
            apartment: body as unknown as Apartment,
            source: "demo",
            requestId: generateRequestId()
        }
    }
}

/** Default scoring config matching Go's DefaultScoring(). */
export function getDefaultScoring(): Scoring {
    return {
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
}
