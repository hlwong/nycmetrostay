// =============================================================================
// Google Maps handoff URL builder.
// Constructs external Google Maps URLs from apartment and scoring state.
// =============================================================================

import type { Apartment, POIPoint } from "@/types"

const GMAPS_BASE = "https://www.google.com/maps"

/**
 * Build a Google Maps URL for an apartment location.
 * Prefers coordinates (precise pin); falls back to address search query.
 */
export function buildApartmentMapsUrl(apartment: Apartment): string {
    if (apartment.googlePlaceId) {
        return `${GMAPS_BASE}/search/?api=1&query=${encodeURIComponent(apartment.addressInput)}&query_place_id=${apartment.googlePlaceId}`
    }

    const lat = apartment.latitude
    const lng = apartment.longitude

    if (lat != null && lng != null && lat !== 0 && lng !== 0) {
        return `${GMAPS_BASE}?q=${lat},${lng}`
    }

    if (apartment.addressInput) {
        return `${GMAPS_BASE}/search/?api=1&query=${encodeURIComponent(apartment.addressInput)}`
    }

    return ""
}

/**
 * Build a Google Maps URL for a POI point.
 * POIs always have coordinates, so this is a simple coordinate query.
 */
export function buildPOIMapsUrl(poi: POIPoint): string {
    if (poi.googlePlaceId) {
        return `${GMAPS_BASE}/search/?api=1&query=${encodeURIComponent(poi.name)}&query_place_id=${poi.googlePlaceId}`
    }
    return `${GMAPS_BASE}?q=${poi.latitude},${poi.longitude}`
}

/**
 * Build an OpenStreetMap URL for a POI point.
 * Uses direct element URL if osmType is available; falls back to coordinate marker.
 */
export function buildOSMPOIMapsUrl(poi: POIPoint): string {
    if (poi.osmType && poi.osmID) {
        return `https://www.openstreetmap.org/${poi.osmType}/${poi.osmID}`
    }
    return `https://www.openstreetmap.org/?mlat=${poi.latitude}&mlon=${poi.longitude}`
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

    const lat = apartment.latitude
    const lng = apartment.longitude

    const origin =
        lat != null && lng != null && lat !== 0 && lng !== 0
            ? `${lat},${lng}`
            : apartment.addressInput

    if (!origin) return ""

    return `${GMAPS_BASE}/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(commuteDestination)}&travelmode=transit`
}
