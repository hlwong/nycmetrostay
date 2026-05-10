import { describe, expect, it } from "vitest"
import type { Apartment, POIPoint } from "@/types"
import {
    buildApartmentMapsUrl,
    buildCommuteMapsUrl,
    buildPOIMapsUrl
} from "@/utils/google-maps-url"

function makeApartment(overrides: Partial<Apartment> = {}): Apartment {
    return {
        id: 1,
        addressInput: "201 W 72nd St",
        addressNormalized:
            "201 West 72nd Street, Manhattan, New York, NY 10023",
        listingUrl: "",
        sourceName: "",
        sourceListingId: "",
        rent: 4650,
        bedrooms: 1,
        bathrooms: 1,
        squareFeet: 720,
        elevator: "unknown",
        laundry: "unknown",
        doorman: "unknown",
        liveInSuper: "unknown",
        dishwasher: "unknown",
        latitude: 40.7789,
        longitude: -73.9815,
        googlePlaceId: undefined,
        vendorPayloadJSON: "{}",
        geocodePayloadJSON: "{}",
        commutePayloadJSON: "{}",
        routePolylineJSON: "{}",
        subwayPayloadJSON: "{}",
        poiPayloadJSON: "{}",
        subwayScoringPayloadJSON: "{}",
        poiScoringPayloadJSON: "{}",
        poiDisplayPayloadJSON: "{}",
        workflowStatus: "new",
        positiveTags: [],
        warningTags: [],
        shortNote: "",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "unresolved",
        confidence: "medium",
        searchFitScore: 94,
        locationFit: 0,
        apartmentSpecFit: 0,
        computed: {
            commutePoints: 0,
            subwayPoints: 0,
            essentialsPoints: 0,
            commuteMinutes: 0,
            nearestSubwayMinutes: 4,
            withinTenMinSubway: true,
            nearbyLinesCount: 0,
            nearestGroceryMinutes: 0,
            nearestPharmacyMinutes: 0,
            essentialsNearbyCount: 0,
            displayContextStale: false,
            budgetPoints: 0,
            bedroomPoints: 0,
            bathroomPoints: 0,
            squareFootagePoints: 0,
            elevatorPoints: 0,
            laundryPoints: 0,
            dishwasherPoints: 0,
            doormanPoints: 0,
            liveInSuperPoints: 0,
            poiContext: { radiusMiles: 1, counts: {}, nearestMinutes: {} }
        },
        ...overrides
    }
}

describe("buildApartmentMapsUrl", () => {
    it("uses Place ID URL when available", () => {
        const apt = makeApartment({
            googlePlaceId: "ChIJVZrUE55ZwokRE1ou0h6DhRQ"
        })
        const url = buildApartmentMapsUrl(apt)
        expect(url).toContain("google.com/maps/search/")
        expect(url).toContain("query=201%20W%2072nd%20St")
        expect(url).toContain("query_place_id=ChIJVZrUE55ZwokRE1ou0h6DhRQ")
    })

    it("uses coordinates when available (no Place ID)", () => {
        const apt = makeApartment()
        const url = buildApartmentMapsUrl(apt)
        expect(url).toBe("https://www.google.com/maps?q=40.7789,-73.9815")
    })

    it("falls back to address when coordinates are zero", () => {
        const apt = makeApartment({ latitude: 0, longitude: 0 })
        const url = buildApartmentMapsUrl(apt)
        expect(url).toContain("google.com/maps/search/")
        expect(url).toContain("201%20W%2072nd%20St")
    })

    it("falls back to address when coordinates are missing", () => {
        const apt = makeApartment({
            latitude: undefined as unknown as number,
            longitude: undefined as unknown as number
        })
        const url = buildApartmentMapsUrl(apt)
        expect(url).toContain("google.com/maps/search/")
    })

    it("returns empty string when no address or coordinates", () => {
        const apt = makeApartment({
            addressInput: "",
            latitude: 0,
            longitude: 0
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
        const apt = makeApartment({ latitude: 0, longitude: 0 })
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
            addressInput: "",
            latitude: 0,
            longitude: 0
        })
        const url = buildCommuteMapsUrl(apt, "Grand Central")
        expect(url).toBe("")
    })
})

describe("buildPOIMapsUrl", () => {
    it("uses Place ID URL when available", () => {
        const poi: POIPoint = {
            id: 1,
            apartmentId: 1,
            name: "Joe's Pizza",
            type: "restaurant",
            latitude: 40.7282,
            longitude: -73.9942,
            distanceM: 240,
            osmID: 12345,
            osmType: "node",
            googlePlaceId: "ChIJ1234"
        }
        const url = buildPOIMapsUrl(poi)
        expect(url).toContain("google.com/maps/search/")
        expect(url).toContain("query=Joe's%20Pizza")
        expect(url).toContain("query_place_id=ChIJ1234")
    })

    it("falls back to coordinate URL when no Place ID", () => {
        const poi: POIPoint = {
            id: 1,
            apartmentId: 1,
            name: "Joe's Pizza",
            type: "restaurant",
            latitude: 40.7282,
            longitude: -73.9942,
            distanceM: 240,
            osmID: 12345,
            osmType: "node"
        }
        const url = buildPOIMapsUrl(poi)
        expect(url).toBe("https://www.google.com/maps?q=40.7282,-73.9942")
    })
})
