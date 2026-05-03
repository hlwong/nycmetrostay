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
}> {
    const snapshot = await loadApartmentSnapshot()
    if (snapshot != null) {
        persistFallbackApartments(snapshot)
        return { apartments: snapshot, source: "demo", sourceState: "cache" }
    }

    try {
        const response = await fetch("/api/apartments")
        if (!response.ok) {
            throw new Error("Failed to load apartments")
        }

        const payload = (await response.json()) as { data: Apartment[] | null }
        if (!Array.isArray(payload.data)) {
            throw new Error("API returned non-array apartments")
        }
        await persistApartmentSnapshot(payload.data)
        return { apartments: payload.data, source: "api", sourceState: "api" }
    } catch {
        const { apartments, sourceState } = loadFallbackApartmentsWithState()
        await persistApartmentSnapshot(apartments)
        return { apartments, source: "demo", sourceState }
    }
}

export async function saveApartment(
    apartment: Apartment,
    isNew: boolean
): Promise<{
    apartment: Apartment
    source: DataSource
    sourceState: ApartmentSourceState
}> {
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

        if (!response.ok) {
            throw new Error("Failed to save apartment")
        }

        const payload = (await response.json()) as { data: Apartment }
        return { apartment: payload.data, source: "api", sourceState: "api" }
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
        return { apartment, source: "demo", sourceState }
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
}> {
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
                sourceState: "api"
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
                sourceState: "api"
            }
        }

        return {
            apartments: [payload.data],
            source: "api",
            sourceState: "api"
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
        return { apartments: allApartments, source: "demo", sourceState }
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
}> {
    try {
        const response = await fetch("/api/preferences")
        if (!response.ok) {
            throw new Error("Failed to load preferences")
        }
        const payload = (await response.json()) as { data: Preferences }
        persistFallbackPreferences(payload.data)
        return { preferences: payload.data, source: "api" }
    } catch {
        const preferences = loadFallbackPreferences()
        persistFallbackPreferences(preferences)
        return { preferences, source: "demo" }
    }
}

export async function savePreferences(
    preferences: Preferences
): Promise<{ preferences: Preferences; source: DataSource }> {
    try {
        const response = await fetch("/api/preferences", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(preferences)
        })
        if (!response.ok) {
            throw new Error("Failed to save preferences")
        }
        const payload = (await response.json()) as { data: Preferences }
        persistFallbackPreferences(payload.data)
        return { preferences: payload.data, source: "api" }
    } catch {
        persistFallbackPreferences(preferences)
        return { preferences, source: "demo" }
    }
}
