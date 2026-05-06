import { act, renderHook, waitFor } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it, beforeAll, beforeEach, afterEach, afterAll } from "vitest"
import { server } from "@/mocks/server"
import type { Apartment } from "@/types"
import { useWorkspaceFilters } from "./useWorkspaceFilters"

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const mockApts: Apartment[] = [
    {
        id: "a", address: "123 Test St", neighborhood: "Chelsea",
        lat: 40.75, lng: -74.0, rent: 3500, beds: "1 bed", baths: "1 bath",
        sqft: 700, score: 85, transit: "4 min to 14 St", status: "Active",
        note: "", amenities: ["Doorman", "Laundry"], selected: false, nearbyPOIs: [],
    },
    {
        id: "b", address: "456 Oak Ave", neighborhood: "Park Slope",
        lat: 40.67, lng: -73.98, rent: 2800, beds: "Studio", baths: "1 bath",
        sqft: 500, score: 72, transit: "8 min to Atlantic Ave", status: "Active",
        note: "Charming studio.", amenities: ["Elevator"], selected: false, nearbyPOIs: [],
    },
    {
        id: "c", address: "789 Pine Rd", neighborhood: "Astoria",
        lat: 40.76, lng: -73.92, rent: 4200, beds: "2 bed", baths: "2 bath",
        sqft: 950, score: 91, transit: "3 min to Broadway", status: "Active",
        note: "Spacious layout.", amenities: ["Doorman", "Elevator", "Pets"],
        selected: false, nearbyPOIs: [],
    },
]

beforeEach(() => {
    try { localStorage.clear() } catch { /* ignore */ }
    // Force API failure so the hook uses frontend-shaped fallback data
    server.use(
        http.get("http://localhost:8000/api/apartments", () => {
            return new HttpResponse(null, { status: 500 })
        }),
    )
})

describe("useWorkspaceFilters", () => {
    it("starts loading and transitions to loaded", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        expect(result.current.status).toBe("loading")
        await waitFor(() => expect(result.current.status).toBe("loaded"))
    })

    it("uses fallback apartments when API fails", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))
        expect(result.current.apartments.length).toBe(3)
    })

    it("filters by search query", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setSearchQuery("chelsea"))
        expect(result.current.derived.visibleApartments.length).toBe(1)
        expect(result.current.derived.visibleApartments[0].address).toBe("123 Test St")
    })

    it("filters by bedrooms", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setBedrooms("studio"))
        expect(result.current.derived.visibleApartments.length).toBe(1)
        expect(result.current.derived.visibleApartments[0].address).toBe("456 Oak Ave")
    })

    it("filters by price range", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setPriceRange([3000, 4000]))
        expect(result.current.derived.visibleApartments.length).toBe(1)
        expect(result.current.derived.visibleApartments[0].address).toBe("123 Test St")
    })

    it("filters by amenities", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setSelectedAmenities(["doorman", "elevator", "pets"]))
        expect(result.current.derived.visibleApartments.length).toBe(1)
        expect(result.current.derived.visibleApartments[0].address).toBe("789 Pine Rd")
    })

    it("sorts by price low to high", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setSort("price-low"))
        const rents = result.current.derived.visibleApartments.map(a => a.rent)
        expect(rents).toEqual([2800, 3500, 4200])
    })

    it("sorts by price high to low", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setSort("price-high"))
        const rents = result.current.derived.visibleApartments.map(a => a.rent)
        expect(rents).toEqual([4200, 3500, 2800])
    })

    it("computes median rent", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))
        expect(result.current.derived.medianRent).toBe(3500)
    })

    it("computes price range bounds", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))
        expect(result.current.state.priceRangeBounds).toEqual([2800, 4200])
    })

    it("handles transit filters", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setSelectedTransitFilters(["Under 10 min to subway"]))
        expect(result.current.derived.visibleApartments.length).toBe(3)
    })

    it("handles exclusion filters", async () => {
        const { result } = renderHook(() => useWorkspaceFilters(mockApts))
        await waitFor(() => expect(result.current.status).toBe("loaded"))

        act(() => result.current.actions.setSelectedExclusionFilters(["Walk-ups"]))
        const visible = result.current.derived.visibleApartments
        expect(visible.length).toBe(2)
    })
})
