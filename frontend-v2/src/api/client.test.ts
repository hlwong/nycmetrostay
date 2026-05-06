import { describe, expect, it, vi, beforeEach } from "vitest"

// Mock the mock-apartments data layer
const mockStorage = new Map<string, string>()

vi.mock("@/data/mock-apartments", () => ({
    readSavedApartments: vi.fn(() => {
        const raw = mockStorage.get("frontend-v2:demo-apartments")
        if (raw) return JSON.parse(raw)
        return []
    }),
    saveAsDemoData: vi.fn((data: unknown) => {
        mockStorage.set("frontend-v2:demo-apartments", JSON.stringify(data))
    })
}))

import {
    loadApartments,
    fetchApartments,
    loadScoringWithFallback,
    saveScoring,
    fetchMapData,
    refreshBatch,
    saveApartmentWithResult,
    getDefaultScoring
} from "@/api/client"

beforeEach(() => {
    mockStorage.clear()
    vi.restoreAllMocks()
})

// --- getDefaultScoring ---

describe("getDefaultScoring", () => {
    it("returns default scoring config with expected fields", () => {
        const config = getDefaultScoring()
        expect(config.budgetMin).toBe(2500)
        expect(config.budgetMax).toBe(4000)
        expect(config.poiRadiusMiles).toBe(1)
        expect(config.elevatorImportance).toBe("must_have")
    })
})

// --- fetchApartments (direct API call) ---

describe("fetchApartments", () => {
    it("returns parsed apartment array on success", async () => {
        globalThis.fetch = vi.fn().mockResolvedValueOnce({
            ok: true,
            status: 200,
            body: {},
            json: () =>
                Promise.resolve({
                    data: [
                        {
                            id: 1,
                            addressInput: "123 Test St",
                            rent: 3500,
                            score: 85
                        }
                    ]
                })
        } as unknown as Response)

        const result = await fetchApartments()
        expect(Array.isArray(result)).toBe(true)
        expect(result[0].addressInput).toBe("123 Test St")
    })

    it("throws APIError on non-200 response", async () => {
        globalThis.fetch = vi.fn().mockResolvedValueOnce({
            ok: false,
            status: 500,
            text: () => Promise.resolve("Internal error")
        } as unknown as Response)

        await expect(fetchApartments()).rejects.toMatchObject({
            status: 500
        })
    })

    it("throws network error as raw Error", async () => {
        globalThis.fetch = vi
            .fn()
            .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        await expect(fetchApartments()).rejects.toThrow("Failed to fetch")
    })
})

// --- loadApartments (with fallback) ---

describe("loadApartments", () => {
    it("returns api source on success", async () => {
        globalThis.fetch = vi.fn().mockResolvedValueOnce({
            ok: true,
            status: 200,
            body: {},
            json: () =>
                Promise.resolve({
                    data: [
                        {
                            id: 1,
                            addressInput: "123 Test St",
                            rent: 3500,
                            score: 85
                        }
                    ]
                })
        } as unknown as Response)

        const result = await loadApartments()
        expect(result.source).toBe("api")
        expect(result.apartments.length).toBe(1)
    })

    it("falls back to demo data from localStorage on error", async () => {
        mockStorage.set(
            "frontend-v2:demo-apartments",
            JSON.stringify([
                {
                    id: "demo-1",
                    address: "Demo St",
                    rent: 3000,
                    beds: "1 bed",
                    baths: "1 bath",
                    sqft: 600,
                    score: 80
                }
            ])
        )

        globalThis.fetch = vi
            .fn()
            .mockRejectedValueOnce(new Error("Connection refused"))

        const result = await loadApartments()
        expect(result.source).toBe("demo")
        expect(result.apartments.length).toBe(1)
    })

    it("returns empty array when no localStorage data on error", async () => {
        globalThis.fetch = vi
            .fn()
            .mockRejectedValueOnce(new Error("Connection refused"))
        const result = await loadApartments()
        expect(result.source).toBe("demo")
        expect(result.apartments.length).toBe(0)
    })
})

// --- loadScoringWithFallback ---

describe("loadScoringWithFallback", () => {
    it("returns local defaults on network error", async () => {
        globalThis.fetch = vi
            .fn()
            .mockRejectedValueOnce(new Error("Connection refused"))
        const result = await loadScoringWithFallback()
        expect(result.source).toBe("local")
        expect(result.scoring.budgetMin).toBe(2500)
    })

    it("returns API data on success", async () => {
        globalThis.fetch = vi.fn().mockResolvedValueOnce({
            ok: true,
            status: 200,
            body: {},
            json: () =>
                Promise.resolve({
                    data: {
                        budgetMin: 3000,
                        budgetMax: 5000,
                        poiRadiusMiles: 2
                    }
                })
        } as unknown as Response)

        const result = await loadScoringWithFallback()
        expect(result.source).toBe("api")
        expect(result.scoring.budgetMin).toBe(3000)
    })
})

// --- saveScoring ---

describe("saveScoring", () => {
    it("sends PUT and resolves void", async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce({
            ok: true,
            status: 200,
            body: {},
            json: () => Promise.resolve({ data: {} })
        } as unknown as Response)
        globalThis.fetch = fetchMock

        // saveScoring returns Promise<void>
        await expect(
            saveScoring({ commuteCutoffMinutes: 45 })
        ).resolves.toBeUndefined()

        expect(fetchMock).toHaveBeenCalledWith(
            "http://localhost:8000/api/scoring",
            expect.objectContaining({
                method: "PUT",
                body: expect.stringContaining("45")
            })
        )
    })
})

// --- fetchMapData ---

describe("fetchMapData", () => {
    it("fetches and unpacks map data", async () => {
        globalThis.fetch = vi.fn().mockResolvedValueOnce({
            ok: true,
            status: 200,
            body: {},
            json: () =>
                Promise.resolve({
                    data: { apartments: [], transitStops: [] }
                })
        } as unknown as Response)

        const result = await fetchMapData()
        expect(result).toHaveProperty("apartments")
        expect(result).toHaveProperty("transitStops")
    })

    it("handles network error", async () => {
        globalThis.fetch = vi
            .fn()
            .mockRejectedValueOnce(new Error("Connection refused"))
        await expect(fetchMapData()).rejects.toThrow("Connection refused")
    })
})

// --- refreshBatch ---

describe("refreshBatch", () => {
    it("sends POST with apartment IDs", async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce({
            ok: true,
            status: 200,
            body: {},
            json: () =>
                Promise.resolve({
                    data: [{ apartmentId: 1, newScore: 92 }]
                })
        } as unknown as Response)
        globalThis.fetch = fetchMock

        const result = await refreshBatch({ apartmentIds: [1, 2] })

        expect(fetchMock).toHaveBeenCalledWith(
            "http://localhost:8000/api/apartments/refresh",
            expect.objectContaining({
                method: "POST",
                body: expect.stringContaining("[1,2]")
            })
        )
        expect(Array.isArray(result)).toBe(true)
    })
})

// --- saveApartmentWithResult ---

describe("saveApartmentWithResult", () => {
    it("sends POST for new apartments", async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce({
            ok: true,
            status: 201,
            body: {},
            json: () =>
                Promise.resolve({ data: { id: 1, addressInput: "New Apt" } })
        } as unknown as Response)
        globalThis.fetch = fetchMock

        const result = await saveApartmentWithResult(
            {
                addressInput: "New Apt",
                listingUrl: "",
                rent: 4000
            },
            true
        )

        expect(fetchMock).toHaveBeenCalledWith(
            "http://localhost:8000/api/apartments",
            expect.objectContaining({ method: "POST" })
        )
        expect(result.source).toBe("api")
    })

    it("sends PATCH for existing apartments", async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce({
            ok: true,
            status: 200,
            body: {},
            json: () =>
                Promise.resolve({
                    data: { id: 1, addressInput: "Updated Apt" }
                })
        } as unknown as Response)
        globalThis.fetch = fetchMock

        const result = await saveApartmentWithResult(
            {
                addressInput: "Updated Apt",
                listingUrl: "",
                rent: 4500
            },
            false
        )

        // PATCH goes to the same /api/apartments endpoint (no ID in URL)
        expect(fetchMock).toHaveBeenCalledWith(
            "http://localhost:8000/api/apartments",
            expect.objectContaining({ method: "PATCH" })
        )
        expect(result.source).toBe("api")
    })

    it("falls back to demo on network error", async () => {
        globalThis.fetch = vi
            .fn()
            .mockRejectedValueOnce(new Error("Connection refused"))

        const result = await saveApartmentWithResult(
            {
                addressInput: "Test",
                listingUrl: ""
            },
            true
        )

        expect(result.source).toBe("demo")
        expect(result.apartment).toHaveProperty("addressInput", "Test")
    })
})
