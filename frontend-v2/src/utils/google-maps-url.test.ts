import { describe, expect, it } from "vitest"
import type { Apartment } from "@/types"
import {
    buildApartmentMapsUrl,
    buildCommuteMapsUrl
} from "@/utils/google-maps-url"

function makeApartment(overrides: Partial<Apartment> = {}): Apartment {
    return {
        id: "test-1",
        address: "201 W 72nd St",
        neighborhood: "Upper West Side",
        rent: 4650,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 720,
        score: 94,
        status: "Top match",
        transit: "4 min to 72 St",
        note: "",
        amenities: [],
        lat: 40.7789,
        lng: -73.9815,
        ...overrides
    }
}

describe("buildApartmentMapsUrl", () => {
    it("uses coordinates when available", () => {
        const apt = makeApartment()
        const url = buildApartmentMapsUrl(apt)
        expect(url).toBe("https://www.google.com/maps?q=40.7789,-73.9815")
    })

    it("falls back to address when coordinates are zero", () => {
        const apt = makeApartment({ lat: 0, lng: 0 })
        const url = buildApartmentMapsUrl(apt)
        expect(url).toContain("google.com/maps/search/")
        expect(url).toContain("201%20W%2072nd%20St")
    })

    it("falls back to address when coordinates are missing", () => {
        const apt = makeApartment({
            lat: undefined as unknown as number,
            lng: undefined as unknown as number
        })
        const url = buildApartmentMapsUrl(apt)
        expect(url).toContain("google.com/maps/search/")
    })

    it("returns empty string when no address or coordinates", () => {
        const apt = makeApartment({
            address: "",
            lat: 0,
            lng: 0
        })
        const url = buildApartmentMapsUrl(apt)
        expect(url).toBe("")
    })
})

describe("buildCommuteMapsUrl", () => {
    it("builds transit directions with coordinates", () => {
        const apt = makeApartment()
        const url = buildCommuteMapsUrl(apt, "Grand Central")
        expect(url).toContain("google.com/maps/dir/")
        expect(url).toContain("origin=40.7789%2C-73.9815")
        expect(url).toContain("destination=Grand%20Central")
        expect(url).toContain("travelmode=transit")
    })

    it("falls back to address origin when coordinates are zero", () => {
        const apt = makeApartment({ lat: 0, lng: 0 })
        const url = buildCommuteMapsUrl(apt, "Grand Central")
        expect(url).toContain("origin=201%20W%2072nd%20St")
    })

    it("returns empty string when commute destination is missing", () => {
        const apt = makeApartment()
        const url = buildCommuteMapsUrl(apt)
        expect(url).toBe("")
    })

    it("returns empty string when both coordinates and address are missing", () => {
        const apt = makeApartment({
            address: "",
            lat: 0,
            lng: 0
        })
        const url = buildCommuteMapsUrl(apt, "Grand Central")
        expect(url).toBe("")
    })
})
