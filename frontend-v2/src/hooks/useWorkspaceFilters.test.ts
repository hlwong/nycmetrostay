import { describe, expect, it } from "vitest"
import type { Apartment, BedroomFilter } from "@/types"
import { createMockApartment } from "@/test-utils/mockApartment"

// Test-local copies of hook filter functions for isolated unit testing,
// updated to use backend field names.

function normalizeText(value: string) {
    return value.trim().toLowerCase()
}

function sortApartments(
    data: Apartment[],
    sort: "final-score" | "search-score" | "price-low" | "price-high"
): Apartment[] {
    const sorted = [...data]
    switch (sort) {
        case "final-score":
            return sorted.sort(
                (a, b) =>
                    (b.finalDecisionScore ?? b.searchFitScore ?? 0) -
                    (a.finalDecisionScore ?? a.searchFitScore ?? 0)
            )
        case "search-score":
            return sorted.sort(
                (a, b) => (b.searchFitScore ?? 0) - (a.searchFitScore ?? 0)
            )
        case "price-low":
            return sorted.sort((a, b) => a.rent - b.rent)
        case "price-high":
            return sorted.sort((a, b) => b.rent - a.rent)
    }
}

function getMedianRent(data: Apartment[]): number {
    const sorted = [...data].sort((a, b) => a.rent - b.rent)
    return sorted[Math.floor(sorted.length / 2)]?.rent ?? 0
}

function getPriceBounds(apartments: Apartment[]): [number, number] {
    if (apartments.length === 0) return [2500, 4000]
    const rents = apartments.map(a => a.rent)
    const min = Math.floor(Math.min(...rents) / 100) * 100
    const max = Math.ceil(Math.max(...rents) / 100) * 100
    return [min, max] as [number, number]
}

function clampPriceRange(
    range: [number, number],
    bounds: [number, number]
): [number, number] {
    const lower = Math.min(Math.max(range[0], bounds[0]), bounds[1])
    const upper = Math.min(Math.max(range[1], bounds[0]), bounds[1])
    return (lower <= upper ? [lower, upper] : [upper, lower]) as [
        number,
        number
    ]
}

function matchesSearch(apartment: Apartment, query: string): boolean {
    const normalizedQuery = normalizeText(query)
    if (!normalizedQuery) return true
    return (
        apartment.addressInput.toLowerCase().includes(normalizedQuery) ||
        apartment.addressNormalized?.toLowerCase().includes(normalizedQuery) ||
        false
    )
}

function matchesBedrooms(apartment: Apartment, filter: BedroomFilter): boolean {
    switch (filter) {
        case "studio":
            return apartment.bedrooms === 0
        case "1br":
            return apartment.bedrooms === 1
        case "2br":
            return apartment.bedrooms >= 2
        default:
            return true
    }
}

function matchesAmenities(apartment: Apartment, selected: string[]): boolean {
    if (selected.length === 0) return true
    return selected.every(amenity => {
        switch (amenity) {
            case "Laundry":
                return apartment.laundry !== "none"
            case "Elevator":
                return apartment.elevator === "yes"
            case "Doorman":
                return apartment.doorman === "yes"
            case "Dishwasher":
                return apartment.dishwasher === "yes"
            default:
                return true
        }
    })
}

function matchesTransitFilters(
    apartment: Apartment,
    selectedTransitFilters: string[]
): boolean {
    if (selectedTransitFilters.length === 0) return true
    return selectedTransitFilters.every(filter => {
        switch (filter) {
            case "Under 10 min to subway":
                return (
                    apartment.computed?.nearestSubwayMinutes <= 10 ||
                    apartment.computed?.withinTenMinSubway === true
                )
            default:
                return true
        }
    })
}

function matchesExclusionFilters(
    apartment: Apartment,
    selectedExclusionFilters: string[]
): boolean {
    if (selectedExclusionFilters.length === 0) return true
    return selectedExclusionFilters.every(filter => {
        switch (filter) {
            case "Walk-ups":
                return apartment.doorman !== "yes"
            default:
                return true
        }
    })
}

// --- Tests ---

describe("sortApartments", () => {
    const a1 = createMockApartment({ id: 1, rent: 1000 })
    const a2 = createMockApartment({ id: 2, rent: 3000 })
    const a3 = createMockApartment({ id: 3, rent: 2000 })
    const data = [a1, a2, a3]

    it("sorts by price low to high", () => {
        const result = sortApartments(data, "price-low")
        expect(result.map(a => a.rent)).toEqual([1000, 2000, 3000])
    })

    it("sorts by price high to low", () => {
        const result = sortApartments(data, "price-high")
        expect(result.map(a => a.rent)).toEqual([3000, 2000, 1000])
    })

    it("sorts by search score descending", () => {
        const result = sortApartments(
            [
                createMockApartment({ id: 1, searchFitScore: 80 }),
                createMockApartment({ id: 2, searchFitScore: 90 }),
                createMockApartment({ id: 3, searchFitScore: 85 })
            ],
            "search-score"
        )
        expect(result.map(a => a.id)).toEqual([2, 3, 1])
    })

    it("does not mutate input", () => {
        const copy = [...data]
        sortApartments(data, "price-low")
        expect(data.map(a => a.id)).toEqual(copy.map(a => a.id))
    })
})

describe("getMedianRent", () => {
    it("returns median for odd count", () => {
        expect(
            getMedianRent([
                createMockApartment({ rent: 1000 }),
                createMockApartment({ rent: 2000 }),
                createMockApartment({ rent: 3000 })
            ])
        ).toBe(2000)
    })

    it("returns median for even count", () => {
        expect(
            getMedianRent([
                createMockApartment({ rent: 1000 }),
                createMockApartment({ rent: 3000 })
            ])
        ).toBe(3000)
    })

    it("returns 0 for empty array", () => {
        expect(getMedianRent([])).toBe(0)
    })
})

describe("getPriceBounds", () => {
    it("returns min/max floored and ceiled to 100s", () => {
        expect(
            getPriceBounds([
                createMockApartment({ rent: 3375 }),
                createMockApartment({ rent: 4840 })
            ])
        ).toEqual([3300, 4900])
    })

    it("returns default for empty", () => {
        expect(getPriceBounds([])).toEqual([2500, 4000])
    })

    it("handles single apartment", () => {
        expect(getPriceBounds([createMockApartment({ rent: 3500 })])).toEqual([
            3500, 3500
        ])
    })
})

describe("clampPriceRange", () => {
    it("clamps below-min to bound min", () => {
        expect(clampPriceRange([2000, 4000], [3000, 5000])).toEqual([
            3000, 4000
        ])
    })

    it("clamps above-max to bound max", () => {
        expect(clampPriceRange([3000, 6000], [3000, 5000])).toEqual([
            3000, 5000
        ])
    })

    it("returns bounds when range fully outside", () => {
        expect(clampPriceRange([6000, 7000], [3000, 5000])).toEqual([
            5000, 5000
        ])
    })

    it("returns range when fully inside", () => {
        expect(clampPriceRange([3500, 4500], [3000, 5000])).toEqual([
            3500, 4500
        ])
    })
})

describe("matchesSearch", () => {
    it("matches addressInput substring case-insensitively", () => {
        expect(
            matchesSearch(
                createMockApartment({ addressInput: "123 Test St" }),
                "test"
            )
        ).toBe(true)
    })

    it("matches addressNormalized substring", () => {
        expect(
            matchesSearch(
                createMockApartment({
                    addressNormalized: "Chelsea, New York, NY"
                }),
                "chel"
            )
        ).toBe(true)
    })

    it("returns true for empty query", () => {
        expect(matchesSearch(createMockApartment(), "")).toBe(true)
    })

    it("returns true for whitespace-only query", () => {
        expect(matchesSearch(createMockApartment(), "   ")).toBe(true)
    })

    it("returns false for non-matching query", () => {
        expect(matchesSearch(createMockApartment(), "brooklyn")).toBe(false)
    })
})

describe("matchesBedrooms", () => {
    it("matches studio filter", () => {
        expect(
            matchesBedrooms(createMockApartment({ bedrooms: 0 }), "studio")
        ).toBe(true)
        expect(
            matchesBedrooms(createMockApartment({ bedrooms: 1 }), "studio")
        ).toBe(false)
    })

    it("matches 1BR filter", () => {
        expect(
            matchesBedrooms(createMockApartment({ bedrooms: 1 }), "1br")
        ).toBe(true)
        expect(
            matchesBedrooms(createMockApartment({ bedrooms: 2 }), "1br")
        ).toBe(false)
    })

    it("matches 2BR filter", () => {
        expect(
            matchesBedrooms(createMockApartment({ bedrooms: 2 }), "2br")
        ).toBe(true)
    })

    it("all passes all", () => {
        expect(
            matchesBedrooms(createMockApartment({ bedrooms: 0 }), "all")
        ).toBe(true)
        expect(
            matchesBedrooms(createMockApartment({ bedrooms: 1 }), "all")
        ).toBe(true)
    })
})

describe("matchesAmenities", () => {
    it("returns true when no amenities selected", () => {
        expect(matchesAmenities(createMockApartment(), [])).toBe(true)
    })

    it("matches single amenity", () => {
        expect(
            matchesAmenities(
                createMockApartment({ doorman: "yes", laundry: "in_unit" }),
                ["Doorman"]
            )
        ).toBe(true)
    })

    it("requires all selected", () => {
        expect(
            matchesAmenities(
                createMockApartment({ doorman: "yes", laundry: "none" }),
                ["Doorman", "Laundry"]
            )
        ).toBe(false)
    })

    it("matches all selected", () => {
        expect(
            matchesAmenities(
                createMockApartment({ doorman: "yes", laundry: "in_unit" }),
                ["Doorman", "Laundry"]
            )
        ).toBe(true)
    })
})

describe("matchesTransitFilters", () => {
    it("returns true when no filters selected", () => {
        expect(matchesTransitFilters(createMockApartment(), [])).toBe(true)
    })

    it("matches Under 10 min to subway", () => {
        expect(
            matchesTransitFilters(
                createMockApartment({
                    computed: {
                        ...createMockApartment().computed,
                        nearestSubwayMinutes: 4
                    }
                }),
                ["Under 10 min to subway"]
            )
        ).toBe(true)
        expect(
            matchesTransitFilters(
                createMockApartment({
                    computed: {
                        ...createMockApartment().computed,
                        nearestSubwayMinutes: 15,
                        withinTenMinSubway: false
                    }
                }),
                ["Under 10 min to subway"]
            )
        ).toBe(false)
    })

    it("unknown filter values are no-ops", () => {
        expect(
            matchesTransitFilters(createMockApartment(), [
                "Walkable neighborhood"
            ])
        ).toBe(true)
    })
})

describe("matchesExclusionFilters", () => {
    it("returns true when no filters selected", () => {
        expect(matchesExclusionFilters(createMockApartment(), [])).toBe(true)
    })

    it("Walk-ups matches apartments without doorman", () => {
        expect(
            matchesExclusionFilters(createMockApartment({ doorman: "no" }), [
                "Walk-ups"
            ])
        ).toBe(true)
        expect(
            matchesExclusionFilters(createMockApartment({ doorman: "yes" }), [
                "Walk-ups"
            ])
        ).toBe(false)
    })

    it("unknown filter values are no-ops", () => {
        expect(
            matchesExclusionFilters(createMockApartment(), ["No fee only"])
        ).toBe(true)
    })
})
