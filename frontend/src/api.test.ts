import { afterEach, describe, expect, it, vi } from "vitest"
import * as api from "./api"
import { demoApartments } from "./data"
import type { Apartment, Preferences } from "./types"

const idbKeyvalMock = vi.hoisted(() => {
    const store = new Map<string, unknown>()

    return {
        store,
        get: vi.fn(async (key: string) => store.get(key)),
        set: vi.fn(async (key: string, value: unknown) => {
            store.set(key, JSON.parse(JSON.stringify(value)))
        }),
        del: vi.fn(async (key: string) => {
            store.delete(key)
        }),
        keys: vi.fn(async () => Array.from(store.keys()))
    }
})

vi.mock("idb-keyval", () => ({
    get: idbKeyvalMock.get,
    set: idbKeyvalMock.set,
    del: idbKeyvalMock.del,
    keys: idbKeyvalMock.keys
}))

const apartmentStorageKey = "nycmetrostay.frontend.apartments"
const apartmentSnapshotKey = "nycmetrostay.frontend.apartments.snapshot"
const preferencesStorageKey = "nycmetrostay.frontend.preferences"

interface StorageMap {
    [key: string]: string
}

function createMockStorage(): StorageMap {
    return {}
}

let mockData: StorageMap

function getStored(key: string): string {
    return mockData[key] ?? "null"
}

function setupMockStorage() {
    mockData = createMockStorage()
    vi.spyOn(window, "localStorage", "get").mockReturnValue({
        getItem: vi.fn((key: string) => mockData[key] ?? null),
        setItem: vi.fn((key: string, value: string) => {
            mockData[key] = value
        }),
        removeItem: vi.fn((key: string) => {
            delete mockData[key]
        }),
        clear: vi.fn(() => {
            Object.keys(mockData).forEach(k => {
                delete mockData[k]
            })
        }),
        get length() {
            return Object.keys(mockData).length
        },
        key: vi.fn((n: number) => Object.keys(mockData)[n] ?? null)
    } as unknown as Storage)
}

function mockFetch(
    response: unknown,
    status = 200,
    headers: Record<string, string> = {}
) {
    return vi.spyOn(global, "fetch").mockResolvedValue(
        new Response(JSON.stringify(response), {
            status,
            headers: {
                "Content-Type": "application/json",
                ...headers
            }
        })
    )
}

function mockFetchError() {
    return vi
        .spyOn(global, "fetch")
        .mockRejectedValue(new Error("Network error"))
}

afterEach(() => {
    vi.restoreAllMocks()
    idbKeyvalMock.store.clear()
})

describe("beforeEach setup", () => {
    it("initializes mock storage", () => {
        setupMockStorage()
        expect(window.localStorage.getItem).toBeDefined()
    })
})

// ── loadFallbackApartments ──

describe("loadFallbackApartments", () => {
    it("returns demo apartments when localStorage is empty", () => {
        setupMockStorage()
        const result = api.loadFallbackApartments()
        expect(result).toEqual(demoApartments)
    })

    it("returns parsed apartments from localStorage", () => {
        setupMockStorage()
        const testApartments: Apartment[] = [
            { ...demoApartments[0], id: 999, rent: 5000 }
        ]
        window.localStorage.setItem(
            apartmentStorageKey,
            JSON.stringify(testApartments)
        )
        const result = api.loadFallbackApartments()
        expect(result).toEqual(testApartments)
        expect(result[0].id).toBe(999)
    })

    it("falls back to demo apartments on invalid JSON", () => {
        setupMockStorage()
        window.localStorage.setItem(apartmentStorageKey, "{invalid json")
        const result = api.loadFallbackApartments()
        expect(result).toEqual(demoApartments)
    })

    it("returns a deep clone that does not affect localStorage", () => {
        setupMockStorage()
        const testApartments: Apartment[] = [{ ...demoApartments[0], id: 888 }]
        window.localStorage.setItem(
            apartmentStorageKey,
            JSON.stringify(testApartments)
        )
        const result = api.loadFallbackApartments()
        result[0].id = 777
        const stored = JSON.parse(getStored(apartmentStorageKey))
        expect(stored[0].id).toBe(888)
    })
})

// ── persistFallbackApartments ──

describe("persistFallbackApartments", () => {
    it("writes apartments to localStorage", () => {
        setupMockStorage()
        const testApartments: Apartment[] = [{ ...demoApartments[0], id: 100 }]
        api.persistFallbackApartments(testApartments)
        const stored = JSON.parse(getStored(apartmentStorageKey))
        expect(stored).toEqual(testApartments)
    })

    it("round-trips through localStorage", () => {
        setupMockStorage()
        const original: Apartment[] = [
            { ...demoApartments[0], id: 200, rent: 3500 }
        ]
        api.persistFallbackApartments(original)
        const loaded = api.loadFallbackApartments()
        expect(loaded).toEqual(original)
    })
})

// ── loadApartments ──

describe("loadApartments", () => {
    it("captures the request id from a successful API response", async () => {
        setupMockStorage()
        const apiData: Apartment[] = [{ ...demoApartments[0], id: 275 }]
        mockFetch({ data: apiData }, 200, { "X-Request-Id": "req-load-1" })

        const result = await api.loadApartments()

        expect(result.requestId).toBe("req-load-1")
        expect(result.source).toBe("api")
    })

    it("returns source demo from indexeddb snapshot on startup without calling fetch", async () => {
        setupMockStorage()
        const snapshot: Apartment[] = [
            {
                ...demoApartments[0],
                id: 250,
                latitude: 40.72,
                longitude: -73.98
            }
        ]
        idbKeyvalMock.store.set(apartmentSnapshotKey, snapshot)
        const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue({
            ok: true,
            json: () => Promise.resolve({ data: [] })
        } as Response)

        const result = await api.loadApartments()

        expect(result.source).toBe("demo")
        expect(result.sourceState).toBe("cache")
        expect(result.apartments).toEqual(snapshot)
        expect(result.apartments[0].latitude).toBe(40.72)
        expect(result.apartments[0].longitude).toBe(-73.98)
        expect(fetchSpy).not.toHaveBeenCalled()
    })

    it("returns source api on success and persists data", async () => {
        setupMockStorage()
        const apiData: Apartment[] = [{ ...demoApartments[0], id: 300 }]
        mockFetch({ data: apiData })
        const result = await api.loadApartments()
        expect(result.source).toBe("api")
        expect(result.sourceState).toBe("api")
        expect(result.apartments).toEqual(apiData)
        expect(JSON.parse(getStored(apartmentStorageKey))).toEqual(apiData)
        expect(idbKeyvalMock.set).toHaveBeenCalled()
    })

    it("returns source demo on 404", async () => {
        setupMockStorage()
        mockFetch({}, 404)
        const result = await api.loadApartments()
        expect(result.source).toBe("demo")
        expect(result.sourceState).toBe("demo")
        expect(result.apartments).toEqual(demoApartments)
    })

    it("captures the request id from a failed API response", async () => {
        setupMockStorage()
        mockFetch({}, 500, { "X-Request-Id": "req-load-fail" })

        const result = await api.loadApartments()

        expect(result.source).toBe("demo")
        expect(result.requestId).toBe("req-load-fail")
    })

    it("returns source demo on network error", async () => {
        setupMockStorage()
        mockFetchError()
        const result = await api.loadApartments()
        expect(result.source).toBe("demo")
        expect(result.sourceState).toBe("demo")
        expect(result.apartments).toEqual(demoApartments)
    })
})

// ── saveApartment ──

describe("saveApartment", () => {
    const testApartment: Apartment = {
        ...demoApartments[0],
        id: 400,
        rent: 3200
    }

    it("returns source api on new apartment success", async () => {
        setupMockStorage()
        mockFetch({ data: { ...testApartment, id: 401 } })
        const result = await api.saveApartment(testApartment, true)
        expect(result.source).toBe("api")
        expect(result.apartment.id).toBe(401)
    })

    it("adds to fallback on new apartment failure", async () => {
        setupMockStorage()
        mockFetchError()
        const result = await api.saveApartment(testApartment, true)
        expect(result.source).toBe("demo")
        expect(result.apartment.id).toBe(400)
        const stored = api.loadFallbackApartments()
        const found = stored.find(a => a.id === 400)
        expect(found).toBeDefined()
    })

    it("returns source api on existing apartment success", async () => {
        setupMockStorage()
        mockFetch({ data: { ...testApartment, rent: 3400 } })
        const result = await api.saveApartment(testApartment, false)
        expect(result.source).toBe("api")
    })

    it("replaces in fallback on existing apartment failure", async () => {
        setupMockStorage()
        const existing: Apartment = {
            ...demoApartments[0],
            id: 400,
            rent: 2800
        }
        window.localStorage.setItem(
            apartmentStorageKey,
            JSON.stringify([existing])
        )
        mockFetchError()
        const result = await api.saveApartment(testApartment, false)
        expect(result.source).toBe("demo")
        const stored = api.loadFallbackApartments()
        const found = stored.find(a => a.id === 400)
        expect(found).toBeDefined()
        expect(found?.rent).toBe(3200)
    })
})

// ── refreshApartments ──

describe("refreshApartments", () => {
    it("returns source api on single apartment success", async () => {
        setupMockStorage()
        mockFetch({ data: { ...demoApartments[0], id: 500 } })
        const result = await api.refreshApartments([500], ["vendor"])
        expect(result.source).toBe("api")
        expect(result.apartments).toEqual([{ ...demoApartments[0], id: 500 }])
    })

    it("returns source api on batch apartment success", async () => {
        setupMockStorage()
        const batchResults = [
            {
                id: 501,
                success: true,
                apartment: { ...demoApartments[0], id: 501 }
            },
            {
                id: 502,
                success: true,
                apartment: { ...demoApartments[1], id: 502 }
            }
        ]
        mockFetch({ data: { results: batchResults } })
        const result = await api.refreshApartments([501, 502], ["vendor"])
        expect(result.source).toBe("api")
        expect(result.apartments).toEqual(batchResults.map(r => r.apartment))
    })

    it("updates only specified domain timestamps on single apartment failure", async () => {
        setupMockStorage()
        const stored: Apartment[] = [
            {
                ...demoApartments[0],
                id: 600,
                geocodedAt: "2025-01-01T00:00:00Z",
                commuteRefreshedAt: "2025-01-01T00:00:00Z"
            }
        ]
        window.localStorage.setItem(apartmentStorageKey, JSON.stringify(stored))
        mockFetchError()
        const result = await api.refreshApartments([600], ["vendor"])
        expect(result.source).toBe("demo")
        expect(result.apartments[0].vendorRefreshedAt).toBeDefined()
        expect(result.apartments[0].vendorRefreshedAt).not.toBe(
            "2025-01-01T00:00:00Z"
        )
        expect(result.apartments[0].geocodedAt).toBe("2025-01-01T00:00:00Z")
        expect(result.apartments[0].commuteRefreshedAt).toBe(
            "2025-01-01T00:00:00Z"
        )
    })

    it("updates multiple domain timestamps on failure", async () => {
        setupMockStorage()
        const stored: Apartment[] = [
            {
                ...demoApartments[0],
                id: 700,
                vendorRefreshedAt: null,
                subwayRefreshedAt: null,
                poiRefreshedAt: null
            }
        ]
        window.localStorage.setItem(apartmentStorageKey, JSON.stringify(stored))
        mockFetchError()
        const result = await api.refreshApartments(
            [700],
            ["geocode", "commute", "poi"]
        )
        expect(result.source).toBe("demo")
        expect(result.apartments[0].geocodedAt).not.toBe(null)
        expect(result.apartments[0].commuteRefreshedAt).not.toBe(null)
        expect(result.apartments[0].poiRefreshedAt).not.toBe(null)
        expect(result.apartments[0].vendorRefreshedAt).toBe(null)
        expect(result.apartments[0].subwayRefreshedAt).toBe(null)
    })

    it("leaves non-targeted apartments unchanged on failure", async () => {
        setupMockStorage()
        const stored: Apartment[] = [
            { ...demoApartments[0], id: 800 },
            {
                ...demoApartments[1],
                id: 801,
                rent: 4500,
                vendorRefreshedAt: null
            }
        ]
        window.localStorage.setItem(apartmentStorageKey, JSON.stringify(stored))
        mockFetchError()
        const result = await api.refreshApartments([800], ["vendor"])
        expect(result.apartments.length).toBe(2)
        const untouched = result.apartments.find(a => a.id === 801)
        expect(untouched?.rent).toBe(4500)
        expect(untouched?.vendorRefreshedAt).toBe(null)
    })

    it("leaves non-targeted timestamps unchanged", async () => {
        setupMockStorage()
        const stored: Apartment[] = [
            {
                ...demoApartments[0],
                id: 900,
                subwayRefreshedAt: "2025-06-15T12:00:00Z"
            }
        ]
        window.localStorage.setItem(apartmentStorageKey, JSON.stringify(stored))
        mockFetchError()
        const result = await api.refreshApartments([900], ["vendor"])
        expect(result.apartments[0].subwayRefreshedAt).toBe(
            "2025-06-15T12:00:00Z"
        )
    })
})

// ── loadFallbackPreferences ──

describe("loadFallbackPreferences", () => {
    it("returns default preferences when localStorage is empty", () => {
        setupMockStorage()
        const result = api.loadFallbackPreferences()
        expect(result).toEqual(api.defaultPreferences)
    })

    it("merges saved data with defaults", () => {
        setupMockStorage()
        const partial: { budgetMin: number; budgetMax: number } = {
            budgetMin: 3000,
            budgetMax: 5000
        }
        window.localStorage.setItem(
            preferencesStorageKey,
            JSON.stringify(partial)
        )
        const result = api.loadFallbackPreferences()
        expect(result.budgetMin).toBe(3000)
        expect(result.budgetMax).toBe(5000)
        expect(result.bedroomsMin).toBe(api.defaultPreferences.bedroomsMin)
    })

    it("falls back to defaults on invalid JSON", () => {
        setupMockStorage()
        window.localStorage.setItem(preferencesStorageKey, "not json")
        const result = api.loadFallbackPreferences()
        expect(result).toEqual(api.defaultPreferences)
    })
})

// ── persistFallbackPreferences ──

describe("persistFallbackPreferences", () => {
    it("writes preferences to localStorage", () => {
        setupMockStorage()
        const prefs: Preferences = {
            ...api.defaultPreferences,
            budgetMin: 4000
        }
        api.persistFallbackPreferences(prefs)
        const stored = JSON.parse(getStored(preferencesStorageKey))
        expect(stored.budgetMin).toBe(4000)
    })

    it("round-trips through localStorage", () => {
        setupMockStorage()
        const original: Preferences = {
            ...api.defaultPreferences,
            budgetMin: 4500,
            poiRadiusMiles: 2
        }
        api.persistFallbackPreferences(original)
        const loaded = api.loadFallbackPreferences()
        expect(loaded.budgetMin).toBe(4500)
        expect(loaded.poiRadiusMiles).toBe(2)
    })
})

// ── loadPreferences ──

describe("loadPreferences", () => {
    it("returns source api on success and persists data", async () => {
        setupMockStorage()
        const apiPrefs: Preferences = {
            ...api.defaultPreferences,
            budgetMin: 3500
        }
        mockFetch({ data: apiPrefs })
        const result = await api.loadPreferences()
        expect(result.source).toBe("api")
        expect(result.preferences.budgetMin).toBe(3500)
        expect(JSON.parse(getStored(preferencesStorageKey)).budgetMin).toBe(
            3500
        )
    })

    it("returns source demo on API failure", async () => {
        setupMockStorage()
        mockFetchError()
        const result = await api.loadPreferences()
        expect(result.source).toBe("demo")
        expect(result.preferences.budgetMin).toBe(
            api.defaultPreferences.budgetMin
        )
    })
})

// ── savePreferences ──

describe("savePreferences", () => {
    it("returns source api on success", async () => {
        setupMockStorage()
        const prefs: Preferences = {
            ...api.defaultPreferences,
            budgetMin: 3000
        }
        mockFetch({ data: prefs }, 200, { "X-Request-Id": "req-pref-save" })
        const result = await api.savePreferences(prefs)
        expect(result.source).toBe("api")
        expect(result.requestId).toBe("req-pref-save")
    })

    it("persists to localStorage and returns demo on failure", async () => {
        setupMockStorage()
        const prefs: Preferences = {
            ...api.defaultPreferences,
            budgetMin: 3000
        }
        mockFetch({}, 500, { "X-Request-Id": "req-pref-fail" })
        const result = await api.savePreferences(prefs)
        expect(result.source).toBe("demo")
        expect(result.requestId).toBe("req-pref-fail")
        const stored = JSON.parse(getStored(preferencesStorageKey))
        expect(stored.budgetMin).toBe(3000)
    })
})

describe("emitOperationalTelemetry", () => {
    it("serializes structured context before posting telemetry", async () => {
        setupMockStorage()
        const fetchSpy = vi
            .spyOn(global, "fetch")
            .mockResolvedValue(new Response(null, { status: 204 }))

        api.emitOperationalTelemetry({
            event_name: "apartment_refresh",
            flow_name: "refresh",
            outcome: "success",
            request_id: "req-telemetry",
            context: {
                apartment_count: 2,
                source_state: "api"
            }
        })

        await Promise.resolve()

        expect(fetchSpy).toHaveBeenCalledTimes(1)
        const [, init] = fetchSpy.mock.calls[0]
        expect(init?.body).toBe(
            JSON.stringify({
                event_name: "apartment_refresh",
                flow_name: "refresh",
                outcome: "success",
                request_id: "req-telemetry",
                context: JSON.stringify({
                    apartment_count: 2,
                    source_state: "api"
                })
            })
        )
    })

    it("posts a compact telemetry payload without recursion when transport fails", async () => {
        setupMockStorage()
        const fetchSpy = vi
            .spyOn(global, "fetch")
            .mockRejectedValue(new Error("telemetry transport unavailable"))

        api.emitOperationalTelemetry({
            event_name: "apartment_save",
            flow_name: "apartment_save",
            outcome: "failure",
            request_id: "req-telemetry"
        })

        await Promise.resolve()

        expect(fetchSpy).toHaveBeenCalledTimes(1)
        expect(fetchSpy).toHaveBeenCalledWith(
            "/api/telemetry",
            expect.objectContaining({
                method: "POST"
            })
        )
    })
})
