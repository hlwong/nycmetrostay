import { describe, expect, it } from "vitest"
import { demoApartments } from "./data"
import {
    buildApartmentGoogleMapsUrl,
    buildCommuteGoogleMapsUrl,
    buildPoiGoogleMapsUrl
} from "./googleMaps"
import type { MapPoiPoint } from "./types"

describe("googleMaps", () => {
    it("builds apartment handoff URLs from coordinates when present", () => {
        expect(buildApartmentGoogleMapsUrl(demoApartments[0])).toBe(
            "https://www.google.com/maps/search/?api=1&query=40.6849%2C-73.9751"
        )
    })

    it("falls back to address query when apartment coordinates are missing", () => {
        expect(
            buildApartmentGoogleMapsUrl({
                ...demoApartments[0],
                latitude: null,
                longitude: null
            })
        ).toBe(
            "https://www.google.com/maps/search/?api=1&query=145+Bergen+St%2C+Brooklyn%2C+NY"
        )
    })

    it("builds transit commute URLs when a destination is configured", () => {
        expect(
            buildCommuteGoogleMapsUrl(demoApartments[0], {
                commuteDestination: "11 Madison Ave, New York, NY"
            })
        ).toBe(
            "https://www.google.com/maps/dir/?api=1&destination=11+Madison+Ave%2C+New+York%2C+NY&travelmode=transit&origin=40.6849%2C-73.9751"
        )
    })

    it("returns null when the commute destination is missing", () => {
        expect(
            buildCommuteGoogleMapsUrl(demoApartments[0], {
                commuteDestination: "   "
            })
        ).toBeNull()
    })

    it("builds POI handoff URLs from coordinates", () => {
        const poi: MapPoiPoint = {
            name: "Key Food",
            latitude: 40.6855,
            longitude: -73.974,
            apartmentId: 101,
            distanceM: 240,
            id: 1,
            osmID: 11,
            type: "grocery"
        }

        expect(buildPoiGoogleMapsUrl(poi)).toBe(
            "https://www.google.com/maps/search/?api=1&query=40.6855%2C-73.974"
        )
    })
})
