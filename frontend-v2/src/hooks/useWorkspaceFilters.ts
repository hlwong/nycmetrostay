import { useMemo, useState } from "react"
import type { Apartment, BedroomFilter, SortFilter } from "@/types"

const FILTER_STORAGE_KEY = "frontend-v2:workspace-filters"

// --- Utility functions ---

function normalizeText(value: string) {
    return value.trim().toLowerCase()
}

function sortApartments(data: Apartment[], sort: SortFilter): Apartment[] {
    const sorted = [...data]
    switch (sort) {
        case "price-low":
            return sorted.sort((a, b) => a.rent - b.rent)
        case "price-high":
            return sorted.sort((a, b) => b.rent - a.rent)
        case "score":
            return sorted.sort((a, b) => b.score - a.score)
        default:
            return sorted
    }
}

function getMedianRent(data: Apartment[]): number {
    const sorted = [...data].sort((a, b) => a.rent - b.rent)
    return sorted[Math.floor(sorted.length / 2)]?.rent ?? 0
}

function getPriceBounds(apartments: Apartment[]): [number, number] {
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

// --- Filter matchers ---

function matchesSearch(apartment: Apartment, query: string): boolean {
    const normalizedQuery = normalizeText(query)
    if (!normalizedQuery) return true
    return [
        apartment.address,
        apartment.neighborhood,
        apartment.transit,
        apartment.status,
        apartment.note,
        apartment.amenities.join(" ")
    ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
}

function matchesBedrooms(apartment: Apartment, filter: BedroomFilter): boolean {
    const bedrooms = apartment.beds.toLowerCase()
    switch (filter) {
        case "studio":
            return bedrooms.includes("studio")
        case "1br":
            return bedrooms.includes("1")
        case "2br":
            return bedrooms.includes("2")
        default:
            return true
    }
}

function matchesAmenities(
    apartment: Apartment,
    selectedAmenities: string[]
): boolean {
    if (selectedAmenities.length === 0) return true
    return selectedAmenities.every(amenity =>
        apartment.amenities.some(
            item => normalizeText(item) === normalizeText(amenity)
        )
    )
}

function parseTransitMinutes(transit: string): number {
    const match = transit.match(/(\d+)\s*min/i)
    return match ? Number(match[1]) : Number.POSITIVE_INFINITY
}

function matchesTransitFilters(
    apartment: Apartment,
    selectedTransitFilters: string[]
): boolean {
    if (selectedTransitFilters.length === 0) return true
    return selectedTransitFilters.every(filter => {
        switch (filter) {
            case "Under 10 min to subway":
                return parseTransitMinutes(apartment.transit) <= 10
            case "Walkable neighborhood":
                return (
                    /walk/i.test(apartment.transit) ||
                    /walk/i.test(apartment.note)
                )
            case "Express access":
                return (
                    /express/i.test(apartment.transit) ||
                    /express/i.test(apartment.note)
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
                return apartment.amenities.some(
                    amenity => normalizeText(amenity) === "doorman"
                )
            case "No fee only":
                return (
                    /no fee/i.test(apartment.note) ||
                    /no fee/i.test(apartment.status)
                )
            case "Short lease":
                return /short lease/i.test(apartment.note)
            case "Pets required":
                return apartment.amenities.some(
                    amenity => normalizeText(amenity) === "pets"
                )
            default:
                return true
        }
    })
}

// --- localStorage persistence ---

type SavedWorkspaceFilters = {
    searchQuery: string
    bedrooms: BedroomFilter
    priceRange: [number, number]
    sort: SortFilter
    selectedAmenities: string[]
    selectedTransitFilters: string[]
    selectedExclusionFilters: string[]
}

function readSavedWorkspaceFilters(
    defaultPriceRange: [number, number]
): SavedWorkspaceFilters {
    if (typeof window === "undefined") {
        return {
            searchQuery: "",
            bedrooms: "all",
            priceRange: defaultPriceRange,
            sort: "featured",
            selectedAmenities: [],
            selectedTransitFilters: [],
            selectedExclusionFilters: []
        }
    }

    try {
        const raw = window.localStorage.getItem(FILTER_STORAGE_KEY)
        if (!raw) throw new Error("missing workspace filters")

        const parsed = JSON.parse(raw) as Partial<SavedWorkspaceFilters>
        return {
            searchQuery:
                typeof parsed.searchQuery === "string"
                    ? parsed.searchQuery
                    : "",
            bedrooms:
                parsed.bedrooms === "all" ||
                parsed.bedrooms === "studio" ||
                parsed.bedrooms === "1br" ||
                parsed.bedrooms === "2br"
                    ? parsed.bedrooms
                    : "all",
            priceRange:
                Array.isArray(parsed.priceRange) &&
                parsed.priceRange.length === 2
                    ? clampPriceRange(
                          [
                              Number(parsed.priceRange[0]),
                              Number(parsed.priceRange[1])
                          ] as [number, number],
                          defaultPriceRange
                      )
                    : defaultPriceRange,
            sort:
                parsed.sort === "featured" ||
                parsed.sort === "price-low" ||
                parsed.sort === "price-high" ||
                parsed.sort === "score"
                    ? parsed.sort
                    : "featured",
            selectedAmenities: Array.isArray(parsed.selectedAmenities)
                ? parsed.selectedAmenities
                : [],
            selectedTransitFilters: Array.isArray(parsed.selectedTransitFilters)
                ? parsed.selectedTransitFilters
                : [],
            selectedExclusionFilters: Array.isArray(
                parsed.selectedExclusionFilters
            )
                ? parsed.selectedExclusionFilters
                : []
        }
    } catch {
        return {
            searchQuery: "",
            bedrooms: "all",
            priceRange: defaultPriceRange,
            sort: "featured",
            selectedAmenities: [],
            selectedTransitFilters: [],
            selectedExclusionFilters: []
        }
    }
}

function saveWorkspaceFilters(filters: SavedWorkspaceFilters) {
    if (typeof window === "undefined") return
    window.localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(filters))
}

// --- Main hook ---

export function useWorkspaceFilters(allApartments: Apartment[]) {
    const priceRangeBounds = useMemo(
        () => getPriceBounds(allApartments),
        [allApartments]
    )

    const savedFilters = useMemo(
        () => readSavedWorkspaceFilters(priceRangeBounds),
        [priceRangeBounds]
    )

    const [searchQuery, setSearchQuery] = useState(savedFilters.searchQuery)
    const [bedrooms, setBedrooms] = useState<BedroomFilter>(
        savedFilters.bedrooms
    )
    const [sort, setSort] = useState<SortFilter>(savedFilters.sort)
    const [priceRange, setPriceRange] = useState<[number, number]>(
        savedFilters.priceRange
    )
    const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
        savedFilters.selectedAmenities
    )
    const [selectedTransitFilters, setSelectedTransitFilters] = useState<
        string[]
    >(savedFilters.selectedTransitFilters)
    const [selectedExclusionFilters, setSelectedExclusionFilters] = useState<
        string[]
    >(savedFilters.selectedExclusionFilters)

    const filteredApartments = useMemo(
        () =>
            allApartments.filter(
                apartment =>
                    matchesSearch(apartment, searchQuery) &&
                    matchesBedrooms(apartment, bedrooms) &&
                    (apartment.rent === 0 ||
                        (apartment.rent >= priceRange[0] &&
                            apartment.rent <= priceRange[1])) &&
                    matchesAmenities(apartment, selectedAmenities) &&
                    matchesTransitFilters(apartment, selectedTransitFilters) &&
                    matchesExclusionFilters(apartment, selectedExclusionFilters)
            ),
        [
            allApartments,
            bedrooms,
            priceRange,
            searchQuery,
            selectedAmenities,
            selectedExclusionFilters,
            selectedTransitFilters
        ]
    )

    const visibleApartments = useMemo(
        () => sortApartments(filteredApartments, sort),
        [filteredApartments, sort]
    )

    const medianRent = getMedianRent(filteredApartments)

    return {
        // State values (for passing to components)
        state: {
            searchQuery,
            bedrooms,
            priceRange,
            sort,
            selectedAmenities,
            selectedTransitFilters,
            selectedExclusionFilters,
            priceRangeBounds
        },
        // Derived computations
        derived: {
            filteredApartments,
            visibleApartments,
            medianRent
        },
        // Actions (dispatch-style)
        actions: {
            setSearchQuery,
            setBedrooms,
            setSort,
            setPriceRange,
            setSelectedAmenities,
            setSelectedTransitFilters,
            setSelectedExclusionFilters,
            saveFilters: () =>
                saveWorkspaceFilters({
                    searchQuery,
                    bedrooms,
                    priceRange,
                    sort,
                    selectedAmenities,
                    selectedTransitFilters,
                    selectedExclusionFilters
                })
        }
    } as const
}

export type { SavedWorkspaceFilters }
