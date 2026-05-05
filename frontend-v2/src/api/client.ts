// =============================================================================
// Typed API client wrapping Go backend REST endpoints.
// All responses are unwrapped from { "data": ... } envelopes.
// Uses native fetch() — zero external dependencies.
// =============================================================================

import {
    readSavedApartments as _readSaved,
    saveAsDemoData as _saveAsDemo
} from "@/data/mock-apartments"
import type { Apartment as LegacyApartment } from "@/types"
import type {
    Apartment,
    ApartmentCreateRequest,
    ApartmentUpdateRequest,
    MapDataResponse,
    Preferences,
    RefreshRequest,
    RefreshResultItem
} from "@/types/backend"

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

// --- Base fetch helper ---

async function fetchJSON<T>(
    url: string,
    options?: RequestInit & { signal?: AbortSignal }
): Promise<T> {
    try {
        const response = await fetch(url, options)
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
            return undefined as unknown as T
        }

        const json = (await response.json()) as APIEnvelope<T>
        return json.data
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
): Promise<Apartment[]> {
    return fetchJSON<Apartment[]>(`${BASE_URL}/api/apartments`, { signal })
}

/** Fetch a single apartment by ID. */
export async function getApartment(
    id: number,
    signal?: AbortSignal
): Promise<Apartment> {
    return fetchJSON<Apartment>(`${BASE_URL}/api/apartments/${id}`, { signal })
}

/** Create or update an apartment. POST when isNew=true; PATCH otherwise. */
export async function saveApartment(
    body: ApartmentCreateRequest | ApartmentUpdateRequest,
    isNew = false,
    signal?: AbortSignal
): Promise<APIEnvelope<Apartment>> {
    if (isNew) {
        return fetchJSON<APIEnvelope<Apartment>>(`${BASE_URL}/api/apartments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal
        })
    }

    // PATCH for updates — backend matches by addressInput in the request body
    return fetchJSON<APIEnvelope<Apartment>>(`${BASE_URL}/api/apartments`, {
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
    signal?: AbortSignal
): Promise<APIEnvelope<Partial<Apartment>>> {
    return fetchJSON<APIEnvelope<Partial<Apartment>>>(
        `${BASE_URL}/api/apartments/${id}/refresh`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ domains }),
            signal
        }
    )
}

/** Refresh derived data for multiple apartments in batch. */
export async function refreshBatch(
    ids: number[],
    domains: RefreshRequest["domains"],
    signal?: AbortSignal
): Promise<RefreshResultItem[]> {
    return fetchJSON<RefreshResultItem[]>(
        `${BASE_URL}/api/apartments/refresh`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ apartmentIds: ids, domains }),
            signal
        }
    )
}

// =============================================================================
// Map data endpoint
// =============================================================================

/** Fetch map viewport data (POI points + route polylines for visible apartments). */
export async function fetchMapData(
    signal?: AbortSignal
): Promise<MapDataResponse> {
    return fetchJSON<MapDataResponse>(`${BASE_URL}/api/map-data`, { signal })
}

// =============================================================================
// Preferences endpoints
// =============================================================================

/** Load saved preferences from the backend. */
export async function loadPreferences(
    signal?: AbortSignal
): Promise<APIEnvelope<Preferences>> {
    return fetchJSON<APIEnvelope<Preferences>>(`${BASE_URL}/api/preferences`, {
        method: "GET",
        signal
    })
}

/** Save preferences to the backend. */
export async function savePreferences(
    prefs: Preferences,
    signal?: AbortSignal
): Promise<void> {
    await fetchJSON<unknown>(`${BASE_URL}/api/preferences`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
        signal
    })
}

// =============================================================================
// Telemetry endpoint
// =============================================================================

/** Send a telemetry event to the backend. */
export async function sendTelemetry(
    event: Record<string, unknown>,
    signal?: AbortSignal
): Promise<void> {
    await fetchJSON<unknown>(`${BASE_URL}/api/telemetry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
        signal
    })
}

// =============================================================================
// Composite load functions (with fallback behavior)
// =============================================================================

/** Load apartments from API; fall back to localStorage demo data on failure. */
export async function loadApartments(
    signal?: AbortSignal
): Promise<{ apartments: Apartment[]; source: "api" | "demo" }> {
    try {
        const data = await fetchApartments(signal)
        // Secondary cache: persist API response to localStorage for offline use
        _saveAsDemo(data as unknown as LegacyApartment[])
        return { apartments: data, source: "api" }
    } catch {
        // Fallback to demo data from localStorage
        const fallback = _readSaved()
        return { apartments: fallback as Apartment[], source: "demo" }
    }
}

/** Load preferences with merge-defaults + localStorage fallback. */
export async function loadPreferencesWithFallback(
    signal?: AbortSignal
): Promise<{ preferences: Preferences; source: "api" | "local" }> {
    try {
        const result = await loadPreferences(signal)
        return { preferences: result.data, source: "api" }
    } catch {
        return { preferences: getDefaultPreferences(), source: "local" }
    }
}

/** Save apartment mutation with rollback support. Returns { apartment, source }. */
export async function saveApartmentWithResult(
    body: ApartmentCreateRequest | ApartmentUpdateRequest,
    isNew = false,
    signal?: AbortSignal
): Promise<{ apartment: Partial<Apartment>; source: "api" | "demo" }> {
    try {
        const result = await saveApartment(body, isNew, signal)
        return { apartment: result.data, source: "api" }
    } catch {
        // Return the optimistic copy for caller to decide rollback
        return { apartment: body as Partial<Apartment>, source: "demo" }
    }
}

/** Default preferences matching Go's DefaultPreferences(). */
export function getDefaultPreferences(): Preferences {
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
