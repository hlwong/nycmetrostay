// =============================================================================
// Google Maps handoff URL builder.
// Constructs external Google Maps URLs from apartment and scoring state.
// =============================================================================

import type { Apartment } from "@/types"

const GMAPS_BASE = "https://www.google.com/maps"

/**
 * Build a Google Maps URL for an apartment location.
 * Prefers coordinates (precise pin); falls back to address search query.
 */
export function buildApartmentMapsUrl(apartment: Apartment): string {
    const lat = apartment.lat as number | undefined
    const lng = apartment.lng as number | undefined

    if (lat != null && lng != null && lat !== 0 && lng !== 0) {
        return `${GMAPS_BASE}?q=${lat},${lng}`
    }

    if (apartment.address) {
        return `${GMAPS_BASE}/search/?api=1&query=${encodeURIComponent(apartment.address)}`
    }

    return ""
}

/**
 * Build a Google Maps directions URL for commute from an apartment
 * to a configured destination. Returns empty string if destination is missing.
 */
export function buildCommuteMapsUrl(
    apartment: Apartment,
    commuteDestination?: string
): string {
    if (!commuteDestination) return ""

    const lat = apartment.lat as number | undefined
    const lng = apartment.lng as number | undefined

    const origin =
        lat != null && lng != null && lat !== 0 && lng !== 0
            ? `${lat},${lng}`
            : apartment.address

    if (!origin) return ""

    return `${GMAPS_BASE}/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(commuteDestination)}&travelmode=transit`
}
