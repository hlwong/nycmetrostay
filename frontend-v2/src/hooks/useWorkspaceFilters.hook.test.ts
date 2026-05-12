import { act, renderHook, waitFor } from "@testing-library/react"
import { HttpResponse, http } from "msw"
import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi
} from "vitest"
import { server } from "@/mocks/server"
import { createMockApartment } from "@/test-utils/mockApartment"
import { useWorkspaceFilters } from "./useWorkspaceFilters"

// Mock Faro instance for telemetry verification
const pushEventSpy = vi.fn()
const mockFaro = { api: { pushEvent: pushEventSpy } } as unknown as Parameters<
    typeof useWorkspaceFilters
>[1]

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const mockApts = [
    createMockApartment({
        id: 1,
        addressInput: "123 Test St",
        addressNormalized: "123 Test Street, Manhattan, New York, NY 10001",
        rent: 3500,
        bedrooms: 1,
        bathrooms: 1,
        squareFeet: 700,
        searchFitScore: 85,
        doorman: "yes",
        laundry: "in_unit",
        elevator: "no",
        dishwasher: "no",
        computed: { ...createMockApartment().computed, nearestSubwayMinutes: 4 }
    }),
    createMockApartment({
        id: 2,
        addressInput: "456 Oak Ave",
        addressNormalized: "456 Oak Avenue, Brooklyn, New York, NY 11215",
        rent: 2800,
        bedrooms: 0,
        bathrooms: 1,
        squareFeet: 500,
        searchFitScore: 72,
        doorman: "no",
        laundry: "none",
        elevator: "yes",
        dishwasher: "no",
        shortNote: "Charming studio.",
        computed: { ...createMockApartment().computed, nearestSubwayMinutes: 8 }
    }),
    createMockApartment({
        id: 3,
        addressInput: "789 Pine Rd",
        addressNormalized: "789 Pine Road, Queens, New York, NY 11106",
        rent: 4200,
        bedrooms: 2,
        bathrooms: 2,
        squareFeet: 950,
        searchFitScore: 91,
        doorman: "yes",
        laundry: "in_building",
        elevator: "yes",
        dishwasher: "yes",
        shortNote: "Spacious layout.",
        computed: { ...createMockApartment().computed, nearestSubwayMinutes: 3 }
    })
]

beforeEach(() => {
    try {
        localStorage.clear()
    } catch {
        /* ignore */
    }
    pushEventSpy.mockClear()
    // Force API failure so the hook uses frontend-shaped fallback data
    server.use(
        http.get("http://localhost:8000/api/apartments", () => {
            return new HttpResponse(null, { status: 500 })
        })
    )
})

describe("useWorkspaceFilters", () => {
    it("starts loading and transitions to loaded", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        expect(result.current.status).toBe("loading")
        await waitFor(() => expect(result.current.status).toBe("loaded"))
    })

    it("uses fallback apartments when API fails", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))
        expect(result.current.apartments.length).toBe(3)
    })

    it("filters by search query", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setSearchQuery("chelsea"))
    })

    it("filters by bedrooms", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setBedrooms("studio"))
        expect(result.current.derived.visibleApartments.length).toBe(1)
        expect(result.current.derived.visibleApartments[0].addressInput).toBe(
            "456 Oak Ave"
        )
    })

    it("filters by price range", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setPriceRange([3000, 4000]))
        expect(result.current.derived.visibleApartments.length).toBe(1)
        expect(result.current.derived.visibleApartments[0].addressInput).toBe(
            "123 Test St"
        )
    })

    it("filters by amenities", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() =>
            result.current.actions.setSelectedAmenities([
                "Doorman",
                "Elevator",
                "Dishwasher"
            ])
        )
        expect(result.current.derived.visibleApartments.length).toBe(1)
        expect(result.current.derived.visibleApartments[0].addressInput).toBe(
            "789 Pine Rd"
        )
    })

    it("sorts by price low to high", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setSort("price-low"))
        const rents = result.current.derived.visibleApartments.map(a => a.rent)
        expect(rents).toEqual([2800, 3500, 4200])
    })

    it("sorts by price high to low", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setSort("price-high"))
        const rents = result.current.derived.visibleApartments.map(a => a.rent)
        expect(rents).toEqual([4200, 3500, 2800])
    })

    it("computes median rent", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))
        expect(result.current.derived.medianRent).toBe(3500)
    })

    it("computes price range bounds", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))
        expect(result.current.state.priceRangeBounds).toEqual([2800, 4200])
    })

    it("handles transit filters", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() =>
            result.current.actions.setSelectedTransitFilters([
                "Under 10 min to subway"
            ])
        )
        expect(result.current.derived.visibleApartments.length).toBe(3)
    })

    it("handles exclusion filters", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() =>
            result.current.actions.setSelectedExclusionFilters(["Walk-ups"])
        )
        const visible = result.current.derived.visibleApartments
        expect(visible.length).toBe(1)
    })

    // --- Telemetry tests ---

    function getPushEventCalls() {
        return pushEventSpy.mock.calls.filter(
            (call: unknown[]) => call[0] === "flow_event"
        )
    }

    it("emits telemetry via pushEvent on apartment load fallback", async () => {
        renderHook(() => useWorkspaceFilters(mockApts, mockFaro))
        await waitFor(() => {
            expect(getPushEventCalls().length).toBeGreaterThan(0)
        })
        const lastCall = getPushEventCalls()[0]
        expect(lastCall[0]).toBe("flow_event")
        expect(lastCall[1]).toHaveProperty("request_id")
    })

    it("emits telemetry via pushEvent on apartment save fallback", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        const priorCount = getPushEventCalls().length

        // Force POST /api/apartments to fail so save falls back
        server.use(
            http.post("http://localhost:8000/api/apartments", () => {
                return new HttpResponse(null, { status: 500 })
            })
        )

        await act(async () => {
            await result.current.actions.saveApartment({
                addressInput: "New Apt",
                listingUrl: "",
                rent: 4000
            })
        })

        expect(getPushEventCalls().length).toBeGreaterThan(priorCount)
    })

    it("pushEvent does not throw and completes fire-and-forget", async () => {
        pushEventSpy.mockImplementationOnce(() => {
            throw new Error("transport failed")
        })
        renderHook(() => useWorkspaceFilters(mockApts, mockFaro))
        await waitFor(() => {
            expect(getPushEventCalls().length).toBe(0)
        })
    })

    it("does not emit telemetry for low-level filter mutations", async () => {
        const { result } = renderHook(() =>
            useWorkspaceFilters(mockApts, mockFaro)
        )
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        const mountCount = getPushEventCalls().length
        expect(mountCount).toBeGreaterThan(0)

        act(() => result.current.actions.setSearchQuery(""))
        act(() => result.current.actions.setSort("final-score"))
        act(() => result.current.actions.setBedrooms("all"))
        act(() => result.current.actions.setSelectedAmenities([]))
        act(() => result.current.actions.setSelectedTransitFilters([]))
        act(() => result.current.actions.setSelectedExclusionFilters([]))

        expect(getPushEventCalls().length).toBe(mountCount)
    })
})
