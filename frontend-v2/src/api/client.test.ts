import { HttpResponse, http } from "msw"
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest"
import { server } from "@/mocks/server"

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

import {
    fetchApartments,
    fetchMapData,
    getDefaultScoring,
    loadApartments,
    loadScoringWithFallback,
    pollForCompletion,
    refreshApartment,
    refreshBatch,
    saveApartmentWithResult,
    saveScoring
} from "@/api/client"
import type { RefreshDomain } from "@/types"

// --- Direct MSW smoke test ---

describe("msw direct", () => {
    it("intercepts fetch", async () => {
        const res = await fetch("http://localhost:8000/api/apartments")
        expect(res.ok).toBe(true)
    })
})

// --- getDefaultScoring ---

describe("getDefaultScoring", () => {
    it("returns default scoring config", () => {
        const config = getDefaultScoring()
        expect(config.budgetMin).toBe(2500)
        expect(config.budgetMax).toBe(4000)
        expect(config.poiRadiusMiles).toBe(1)
        expect(config.elevatorImportance).toBe("must_have")
    })
})

// --- fetchApartments ---

describe("fetchApartments", () => {
    it("returns parsed array via MSW", async () => {
        const result = await fetchApartments()
        expect(Array.isArray(result.data)).toBe(true)
        expect(result.data[0].addressInput).toBe("201 W 72nd St")
        expect(typeof result.requestId).toBe("string")
        expect(result.requestId.length).toBeGreaterThan(0)
    })

    it("throws APIError on 500", async () => {
        server.use(
            http.get("http://localhost:8000/api/apartments", () => {
                return new HttpResponse("error", { status: 500 })
            })
        )
        await expect(fetchApartments()).rejects.toMatchObject({ status: 500 })
    })
})

// --- loadApartments ---

describe("loadApartments", () => {
    it("returns api source via MSW", async () => {
        const result = await loadApartments()
        expect(result.source).toBe("api")
        expect(result.apartments.length).toBe(8)
    })

    it("falls back to demo on API error", async () => {
        server.use(
            http.get("http://localhost:8000/api/apartments", () => {
                return HttpResponse.error()
            })
        )
        const result = await loadApartments()
        expect(result.source).toBe("demo")
        // Falls back to readSavedApartments() which reads localStorage
        // (empty in clean test, so returns initialApartments default)
    })
})

// --- loadScoringWithFallback ---

describe("loadScoringWithFallback", () => {
    it("returns MSW scoring data", async () => {
        const result = await loadScoringWithFallback()
        expect(result.source).toBe("api")
        expect(result.scoring.budgetMin).toBe(2500)
    })

    it("falls back to local on API error", async () => {
        server.use(
            http.get("http://localhost:8000/api/scoring", () => {
                return HttpResponse.error()
            })
        )
        const result = await loadScoringWithFallback()
        expect(result.source).toBe("local")
    })
})

// --- saveScoring ---

describe("saveScoring", () => {
    it("sends PUT via MSW", async () => {
        const fullScoring = getDefaultScoring()
        await expect(saveScoring(fullScoring)).resolves.toBeUndefined()
    })
})

// --- fetchMapData ---

describe("fetchMapData", () => {
    it("fetches map data via MSW", async () => {
        const result = await fetchMapData()
        expect(result.data).toBeDefined()
        expect(typeof result.requestId).toBe("string")
    })

    it("handles 500 error", async () => {
        server.use(
            http.get("http://localhost:8000/api/map-data", () => {
                return new HttpResponse(null, { status: 500 })
            })
        )
        await expect(fetchMapData()).rejects.toMatchObject({ status: 500 })
    })
})

// --- refreshBatch ---

describe("refreshBatch", () => {
    it("sends POST and returns accepted via MSW", async () => {
        const domains: RefreshDomain[] = ["vendor"]
        const result = await refreshBatch([1, 2], domains)
        expect(result.accepted).toBe(true)
    })
})

// --- refreshApartment ---

describe("refreshApartment", () => {
    it("returns accepted on 202", async () => {
        const result = await refreshApartment(1, ["vendor"])
        expect(result.accepted).toBe(true)
        expect(result.conflict).toBeUndefined()
    })

    it("returns conflict on 409", async () => {
        server.use(
            http.post(
                "http://localhost:8000/api/apartments/:id/refresh",
                () => {
                    return HttpResponse.json(
                        { data: { accepted: false, conflict: true } },
                        { status: 409 }
                    )
                }
            )
        )
        const result = await refreshApartment(1, ["vendor"])
        expect(result.accepted).toBe(false)
        expect(result.conflict).toBe(true)
    })
})

// --- pollForCompletion ---

const TEST_REQUEST_ID = "test-req-123"

describe("pollForCompletion", () => {
    it("returns completed when status endpoint returns completed", async () => {
        server.use(
            http.get("http://localhost:8000/api/apartments/:id/status", () => {
                return HttpResponse.json({
                    data: { id: 1, refresh_status: "completed" }
                })
            })
        )
        const result = await pollForCompletion(1, TEST_REQUEST_ID, 10000)
        expect(result.status).toBe("completed")
    })

    it("returns failed when status endpoint returns failed", async () => {
        server.use(
            http.get("http://localhost:8000/api/apartments/:id/status", () => {
                return HttpResponse.json({
                    data: { id: 1, refresh_status: "failed" }
                })
            })
        )
        const result = await pollForCompletion(1, TEST_REQUEST_ID, 10000)
        expect(result.status).toBe("failed")
    })

    it("returns timeout after deadline with final check showing pending", async () => {
        let callCount = 0
        server.use(
            http.get("http://localhost:8000/api/apartments/:id/status", () => {
                callCount++
                return HttpResponse.json({
                    data: { id: 1, refresh_status: "pending" }
                })
            })
        )
        // Short timeout for test
        const result = await pollForCompletion(1, TEST_REQUEST_ID, 100)
        expect(result.status).toBe("timeout")
        expect(callCount).toBeGreaterThanOrEqual(1)
    })

    it("returns aborted when signal is already aborted", async () => {
        const controller = new AbortController()
        controller.abort()
        const result = await pollForCompletion(
            1,
            TEST_REQUEST_ID,
            10000,
            controller.signal
        )
        expect(result.status).toBe("aborted")
    })
})

// --- saveApartmentWithResult ---

describe("saveApartmentWithResult", () => {
    it("creates new apartment via MSW", async () => {
        const result = await saveApartmentWithResult(
            { addressInput: "New Apt", listingUrl: "", rent: 4000 },
            true
        )
        expect(result.source).toBe("api")
        expect(result.apartment).toHaveProperty("addressInput", "New Apt")
    })

    it("updates existing via MSW", async () => {
        const result = await saveApartmentWithResult(
            { addressInput: "201 W 72nd St", listingUrl: "", rent: 4800 },
            false,
            1
        )
        expect(result.source).toBe("api")
    })

    it("falls back to demo on error", async () => {
        server.use(
            http.post("http://localhost:8000/api/apartments", () => {
                return HttpResponse.error()
            })
        )
        const result = await saveApartmentWithResult(
            { addressInput: "Test", listingUrl: "" },
            true
        )
        expect(result.source).toBe("demo")
    })
})
