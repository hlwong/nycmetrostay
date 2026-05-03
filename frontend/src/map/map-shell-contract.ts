import type { Apartment, MapDataApartment } from "../types"

export interface MapDataSnapshotRecord {
    apartments: MapDataApartment[]
    shellApartmentIds: number[]
}

interface ReconciledMapData {
    apartments: MapDataApartment[]
    unexpectedApartmentIds: number[]
    mismatchedPoiApartmentIds: number[]
}

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T
}

export function normalizeApartmentIds(
    apartmentIds: readonly number[]
): number[] {
    const seen = new Set<number>()
    const normalized: number[] = []

    for (const apartmentId of apartmentIds) {
        if (!Number.isInteger(apartmentId) || apartmentId <= 0) {
            continue
        }
        if (seen.has(apartmentId)) {
            continue
        }
        seen.add(apartmentId)
        normalized.push(apartmentId)
    }

    return normalized
}

export function hasRenderableApartmentCoordinates(apartment: {
    latitude: number | null
    longitude: number | null
}): boolean {
    return (
        Number.isFinite(apartment.latitude) &&
        Number.isFinite(apartment.longitude) &&
        apartment.latitude !== 0 &&
        apartment.longitude !== 0
    )
}

export function buildMapDataSnapshotRecord(
    apartments: readonly MapDataApartment[],
    shellApartmentIds: readonly number[] = apartments.map(
        apartment => apartment.id
    )
): MapDataSnapshotRecord {
    return {
        apartments: clone([...apartments]),
        shellApartmentIds: normalizeApartmentIds(shellApartmentIds)
    }
}

export function decodeMapDataSnapshotRecord(
    value: unknown
): MapDataSnapshotRecord | null {
    if (Array.isArray(value)) {
        return buildMapDataSnapshotRecord(value as MapDataApartment[])
    }
    if (value == null || typeof value !== "object") {
        return null
    }

    const snapshot = value as {
        apartments?: unknown
        shellApartmentIds?: unknown
    }

    if (!Array.isArray(snapshot.apartments)) {
        return null
    }

    const shellApartmentIds = Array.isArray(snapshot.shellApartmentIds)
        ? (snapshot.shellApartmentIds as number[])
        : snapshot.apartments
              .map(item =>
                  item != null && typeof item === "object"
                      ? Number((item as { id?: unknown }).id)
                      : NaN
              )
              .filter(Number.isInteger)

    return buildMapDataSnapshotRecord(
        snapshot.apartments as MapDataApartment[],
        shellApartmentIds
    )
}

export function reconcileMapDataApartments(
    apartments: readonly MapDataApartment[],
    shellApartmentIds: readonly number[]
): ReconciledMapData {
    const canonicalIds = new Set(normalizeApartmentIds(shellApartmentIds))
    const reconciled: MapDataApartment[] = []
    const unexpectedApartmentIds: number[] = []
    const mismatchedPoiApartmentIds: number[] = []

    for (const apartment of apartments) {
        if (!canonicalIds.has(apartment.id)) {
            unexpectedApartmentIds.push(apartment.id)
            continue
        }

        if (
            apartment.poiPoints.some(
                point => point.apartmentId !== apartment.id
            )
        ) {
            mismatchedPoiApartmentIds.push(apartment.id)
            continue
        }

        reconciled.push(clone(apartment))
    }

    return {
        apartments: reconciled,
        unexpectedApartmentIds,
        mismatchedPoiApartmentIds
    }
}

export function snapshotHasDivergentApartmentIds(
    snapshot: MapDataSnapshotRecord,
    shellApartmentIds: readonly number[]
): boolean {
    const canonicalIds = normalizeApartmentIds(shellApartmentIds)
    const canonicalIdSet = new Set(canonicalIds)

    if (
        snapshot.shellApartmentIds.some(
            apartmentId => !canonicalIdSet.has(apartmentId)
        )
    ) {
        return true
    }

    const reconciled = reconcileMapDataApartments(
        snapshot.apartments,
        canonicalIds
    )

    return (
        reconciled.unexpectedApartmentIds.length > 0 ||
        reconciled.mismatchedPoiApartmentIds.length > 0
    )
}

export function buildShellPreviewMapData(
    apartments: readonly Apartment[]
): MapDataApartment[] {
    return apartments
        .filter(hasRenderableApartmentCoordinates)
        .map(apartment => ({
            id: apartment.id,
            addressInput: apartment.addressInput,
            latitude: apartment.latitude ?? 0,
            longitude: apartment.longitude ?? 0,
            finalDecisionScore:
                apartment.finalDecisionScore ?? apartment.searchFitScore ?? 0,
            commuteMinutes: apartment.computed.commuteMinutes ?? 0,
            POIDisplayRefreshedAt: apartment.poiDisplayRefreshedAt,
            CommuteRefreshedAt: apartment.commuteRefreshedAt,
            GeocodedAt: apartment.geocodedAt,
            poiPoints: [],
            routePolyline: null
        }))
}
