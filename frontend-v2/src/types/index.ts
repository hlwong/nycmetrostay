// =============================================================================
// Legacy frontend types (simplified mock-only schema — kept for backward compat)
// =============================================================================
export type BedroomFilter = "all" | "studio" | "1br" | "2br"
export type SortFilter = "featured" | "price-low" | "price-high" | "score"

export type POICategory =
    | "transit"
    | "dining"
    | "shopping"
    | "parks"
    | "healthcare"

export type NearbyPOI = {
    category: POICategory
    name: string
    lat: number
    lng: number
    distanceMeters: number
}

/**
 * Legacy Apartment type — simplified schema used by mock data and existing UI.
 * Kept as an alias for backward compatibility during migration to backend.ts types.
 */
export type Apartment = {
    id: string
    address: string
    neighborhood: string
    rent: number
    beds: string
    baths: string
    sqft: number
    score: number
    status: string
    transit: string
    note: string
    amenities: string[]
    lat: number
    lng: number
    nearbyPOIs?: NearbyPOI[]
    selected?: boolean
}

export type ApartmentInput = Omit<Apartment, "lat" | "lng" | "id"> & {
    id?: string
}
