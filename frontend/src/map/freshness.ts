import type { Apartment, MapDataApartment } from "../types"

export type FreshnessBand = "green" | "yellow" | "red" | "gray"

const dayMs = 24 * 60 * 60 * 1000

function toTimestamp(value: string | null | undefined): number | null {
    if (!value) {
        return null
    }

    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : null
}

function oldestTimestamp(
    values: Array<string | null | undefined>
): number | null {
    let oldest: number | null = null

    for (const value of values) {
        const timestamp = toTimestamp(value)
        if (timestamp == null) {
            continue
        }
        oldest = oldest == null ? timestamp : Math.min(oldest, timestamp)
    }

    return oldest
}

export function getFreshnessBandFromAge(ageMs: number | null): FreshnessBand {
    if (ageMs == null) {
        return "gray"
    }
    if (ageMs < 7 * dayMs) {
        return "green"
    }
    if (ageMs < 21 * dayMs) {
        return "yellow"
    }
    return "red"
}

export function getFreshnessBandFromApartment(
    apartment:
        | Pick<
              Apartment,
              "geocodedAt" | "commuteRefreshedAt" | "poiDisplayRefreshedAt"
          >
        | Pick<
              MapDataApartment,
              "GeocodedAt" | "CommuteRefreshedAt" | "POIDisplayRefreshedAt"
          >
): FreshnessBand {
    const sourceDates =
        "CommuteRefreshedAt" in apartment
            ? [
                  apartment.GeocodedAt,
                  apartment.CommuteRefreshedAt,
                  apartment.POIDisplayRefreshedAt
              ]
            : [
                  apartment.geocodedAt,
                  apartment.commuteRefreshedAt,
                  apartment.poiDisplayRefreshedAt
              ]

    const oldest = oldestTimestamp(sourceDates)
    if (oldest == null) {
        return "gray"
    }

    return getFreshnessBandFromAge(Date.now() - oldest)
}

export function getFreshnessLabel(band: FreshnessBand): string {
    switch (band) {
        case "green":
            return "fresh"
        case "yellow":
            return "aging"
        case "red":
            return "stale"
        case "gray":
            return "unknown"
    }
}
