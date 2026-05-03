import type { Apartment, MapPoiPoint, Preferences } from "./types"

const GOOGLE_MAPS_SEARCH_URL = "https://www.google.com/maps/search/"
const GOOGLE_MAPS_DIRECTIONS_URL = "https://www.google.com/maps/dir/"

function hasValidCoordinates(
    latitude: number | null | undefined,
    longitude: number | null | undefined
): boolean {
    return (
        latitude != null &&
        longitude != null &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude !== 0 &&
        longitude !== 0
    )
}

function buildCoordinateQuery(latitude: number, longitude: number): string {
    return `${latitude},${longitude}`
}

export function buildApartmentGoogleMapsUrl(
    apartment: Pick<Apartment, "addressInput" | "latitude" | "longitude">
): string | null {
    const params = new URLSearchParams({ api: "1" })
    const { latitude, longitude } = apartment

    if (
        latitude != null &&
        longitude != null &&
        hasValidCoordinates(latitude, longitude)
    ) {
        params.set("query", buildCoordinateQuery(latitude, longitude))
        return `${GOOGLE_MAPS_SEARCH_URL}?${params.toString()}`
    }

    const address = apartment.addressInput.trim()
    if (address === "") {
        return null
    }

    params.set("query", address)
    return `${GOOGLE_MAPS_SEARCH_URL}?${params.toString()}`
}

export function buildCommuteGoogleMapsUrl(
    apartment: Pick<Apartment, "addressInput" | "latitude" | "longitude">,
    preferences: Pick<Preferences, "commuteDestination">
): string | null {
    const destination = preferences.commuteDestination.trim()
    if (destination === "") {
        return null
    }

    const params = new URLSearchParams({
        api: "1",
        destination,
        travelmode: "transit"
    })

    const { latitude, longitude } = apartment

    if (
        latitude != null &&
        longitude != null &&
        hasValidCoordinates(latitude, longitude)
    ) {
        params.set("origin", buildCoordinateQuery(latitude, longitude))
        return `${GOOGLE_MAPS_DIRECTIONS_URL}?${params.toString()}`
    }

    const address = apartment.addressInput.trim()
    if (address === "") {
        return null
    }

    params.set("origin", address)
    return `${GOOGLE_MAPS_DIRECTIONS_URL}?${params.toString()}`
}

export function buildPoiGoogleMapsUrl(
    poi: Pick<MapPoiPoint, "name" | "latitude" | "longitude">
): string | null {
    const params = new URLSearchParams({ api: "1" })
    const { latitude, longitude } = poi

    if (
        latitude != null &&
        longitude != null &&
        hasValidCoordinates(latitude, longitude)
    ) {
        params.set("query", buildCoordinateQuery(latitude, longitude))
        return `${GOOGLE_MAPS_SEARCH_URL}?${params.toString()}`
    }

    const name = poi.name.trim()
    if (name === "") {
        return null
    }

    params.set("query", name)
    return `${GOOGLE_MAPS_SEARCH_URL}?${params.toString()}`
}

export function canOpenGoogleMapsForApartment(
    apartment: Pick<Apartment, "addressInput" | "latitude" | "longitude">
): boolean {
    return buildApartmentGoogleMapsUrl(apartment) != null
}

export function canOpenCommuteInGoogleMaps(
    apartment: Pick<Apartment, "addressInput" | "latitude" | "longitude">,
    preferences: Pick<Preferences, "commuteDestination">
): boolean {
    return buildCommuteGoogleMapsUrl(apartment, preferences) != null
}

export function canOpenPoiInGoogleMaps(
    poi: Pick<MapPoiPoint, "name" | "latitude" | "longitude">
): boolean {
    return buildPoiGoogleMapsUrl(poi) != null
}
