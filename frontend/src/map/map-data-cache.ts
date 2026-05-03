import { del, get, set } from "idb-keyval"
import type { MapDataApartment } from "../types"
import {
    buildMapDataSnapshotRecord,
    decodeMapDataSnapshotRecord,
    type MapDataSnapshotRecord,
    snapshotHasDivergentApartmentIds
} from "./map-shell-contract"

const mapDataSnapshotKey = "nycmetrostay.frontend.map-data.snapshot"

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T
}

export async function loadMapDataSnapshotRecord(): Promise<MapDataSnapshotRecord | null> {
    try {
        const snapshot = await get<unknown>(mapDataSnapshotKey)
        return decodeMapDataSnapshotRecord(snapshot)
    } catch {
        return null
    }
}

export async function loadMapDataSnapshot(): Promise<
    MapDataApartment[] | null
> {
    const snapshot = await loadMapDataSnapshotRecord()
    return snapshot == null ? null : clone(snapshot.apartments)
}

export async function persistMapDataSnapshot(
    apartments: MapDataApartment[],
    shellApartmentIds: readonly number[] = apartments.map(
        apartment => apartment.id
    )
): Promise<void> {
    try {
        await set(
            mapDataSnapshotKey,
            buildMapDataSnapshotRecord(apartments, shellApartmentIds)
        )
    } catch {
        // Map data cache is best-effort.
    }
}

export async function invalidateDivergentMapDataSnapshot(
    shellApartmentIds: readonly number[]
): Promise<boolean> {
    try {
        const snapshot = await loadMapDataSnapshotRecord()
        if (
            snapshot == null ||
            !snapshotHasDivergentApartmentIds(snapshot, shellApartmentIds)
        ) {
            return false
        }
        await del(mapDataSnapshotKey)
        return true
    } catch {
        return false
    }
}

export async function invalidateMapDataSnapshot(): Promise<void> {
    try {
        await del(mapDataSnapshotKey)
    } catch {
        // Map data cache invalidation is best-effort.
    }
}
