import { describe, expect, it } from "vitest"
import { applyVendorSuggestion, createBlankApartment } from "./apartment-utils"

describe("apartment-utils", () => {
    it("keeps optional quick-add numeric fields unknown in blank drafts", () => {
        const apartment = createBlankApartment(17)

        expect(apartment.rent).toBeNull()
        expect(apartment.bedrooms).toBeNull()
        expect(apartment.bathrooms).toBeNull()
        expect(apartment.squareFeet).toBeNull()
    })

    it("preserves real zero vendor values instead of collapsing them to unknown", () => {
        const apartment = createBlankApartment(18)

        const withSuggestion = applyVendorSuggestion({
            ...apartment,
            vendorSuggestion: {
                provider: "rentcast",
                sourceListingId: "listing-18",
                sourceName: "Rentcast",
                rent: 0,
                bedrooms: 0,
                bathrooms: 0,
                squareFeet: 0,
                elevator: "unknown",
                laundry: "unknown",
                doorman: "unknown",
                liveInSuper: "unknown",
                dishwasher: "unknown",
                unitNumber: "",
                description: "",
                listingStatus: "active",
                confidence: "low"
            }
        })

        expect(withSuggestion.rent).toBe(0)
        expect(withSuggestion.bedrooms).toBe(0)
        expect(withSuggestion.bathrooms).toBe(0)
        expect(withSuggestion.squareFeet).toBe(0)
    })
})
