import { del, get, set } from "idb-keyval"
import type { MapDataApartment } from "../types"

const mapDataSnapshotKey = "nycmetrostay.frontend.map-data.snapshot"

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T
}

export async function loadMapDataSnapshot(): Promise<
    MapDataApartment[] | null
> {
    try {
        const snapshot = await get<MapDataApartment[]>(mapDataSnapshotKey)
        return Array.isArray(snapshot) ? clone(snapshot) : null
    } catch {
        return null
    }
}

export async function persistMapDataSnapshot(
    apartments: MapDataApartment[]
): Promise<void> {
    try {
        await set(mapDataSnapshotKey, clone(apartments))
    } catch {
        // Map data cache is best-effort.
    }
}

export async function invalidateMapDataSnapshot(): Promise<void> {
    try {
        await del(mapDataSnapshotKey)
    } catch {
        // Map data cache invalidation is best-effort.
    }
}
