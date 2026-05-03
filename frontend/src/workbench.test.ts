import { describe, expect, it } from "vitest"
import { createBlankApartment } from "./apartment-utils"
import {
    formatBedsBaths,
    formatCount,
    formatCurrency,
    formatPricePerSqft,
    getSortComparator
} from "./workbench"

describe("workbench formatting foundations", () => {
    it("renders blank quick-add numeric fields as explicit unknown values", () => {
        const apartment = createBlankApartment(21)

        expect(formatCurrency(apartment.rent)).toBe("Unknown")
        expect(formatBedsBaths(apartment)).toBe("Unknown / Unknown")
        expect(formatCount(apartment.squareFeet, "sq ft")).toBe("Unknown")
        expect(formatPricePerSqft(apartment.rent, apartment.squareFeet)).toBe(
            "N/A"
        )
    })

    it("keeps real zero values visible instead of treating them as unknown", () => {
        expect(formatCurrency(0)).toBe("$0")
        expect(formatCount(0, "bd")).toBe("0 bd")
        expect(formatPricePerSqft(0, 400)).toBe("$0/sqft")
    })

    it("sorts zero-rent apartments ahead of positive rents and unknown rents", () => {
        const comparator = getSortComparator("price")
        const knownRent = {
            ...createBlankApartment(31),
            addressNormalized: "Known rent",
            rent: 2500
        }
        const zeroRent = {
            ...createBlankApartment(32),
            addressNormalized: "Zero rent",
            rent: 0
        }
        const unknownRent = {
            ...createBlankApartment(33),
            addressNormalized: "Unknown rent",
            rent: null
        }

        const sorted = [knownRent, unknownRent, zeroRent].sort(comparator)

        expect(sorted.map(apartment => apartment.id)).toEqual([32, 31, 33])
    })
})
