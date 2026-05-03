import { afterEach, describe, expect, it, vi } from "vitest"
import {
    invalidateDivergentMapDataSnapshot,
    invalidateMapDataSnapshot,
    loadMapDataSnapshot,
    loadMapDataSnapshotRecord,
    persistMapDataSnapshot
} from "./map-data-cache"

const idbKeyvalMock = vi.hoisted(() => {
    const store = new Map<string, unknown>()

    return {
        store,
        get: vi.fn(async (key: string) => store.get(key)),
        set: vi.fn(async (key: string, value: unknown) => {
            store.set(key, JSON.parse(JSON.stringify(value)))
        }),
        del: vi.fn(async (key: string) => {
            store.delete(key)
        })
    }
})

vi.mock("idb-keyval", () => ({
    get: idbKeyvalMock.get,
    set: idbKeyvalMock.set,
    del: idbKeyvalMock.del
}))

afterEach(() => {
    idbKeyvalMock.store.clear()
    vi.clearAllMocks()
})

describe("map-data-cache", () => {
    it("loads, persists shell identity metadata, and invalidates the cached snapshot", async () => {
        const snapshot = [
            {
                id: 1,
                addressInput: "123 Example St",
                latitude: 40.7,
                longitude: -73.9,
                finalDecisionScore: 42,
                commuteMinutes: 18,
                POIDisplayRefreshedAt: null,
                CommuteRefreshedAt: null,
                GeocodedAt: null,
                poiPoints: [],
                routePolyline: null
            }
        ]

        await persistMapDataSnapshot(snapshot, [1, 2])
        expect(idbKeyvalMock.set).toHaveBeenCalledWith(
            "nycmetrostay.frontend.map-data.snapshot",
            {
                apartments: snapshot,
                shellApartmentIds: [1, 2]
            }
        )

        const loaded = await loadMapDataSnapshot()
        expect(loaded).toEqual(snapshot)
        await expect(loadMapDataSnapshotRecord()).resolves.toEqual({
            apartments: snapshot,
            shellApartmentIds: [1, 2]
        })

        await invalidateMapDataSnapshot()
        expect(idbKeyvalMock.del).toHaveBeenCalledWith(
            "nycmetrostay.frontend.map-data.snapshot"
        )
        await expect(loadMapDataSnapshot()).resolves.toBeNull()
    })

    it("loads legacy array snapshots without stored shell metadata", async () => {
        const legacySnapshot = [
            {
                id: 7,
                addressInput: "7 Legacy Ave",
                latitude: 40.71,
                longitude: -73.95,
                finalDecisionScore: 38,
                commuteMinutes: 22,
                POIDisplayRefreshedAt: null,
                CommuteRefreshedAt: null,
                GeocodedAt: null,
                poiPoints: [],
                routePolyline: null
            }
        ]
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            legacySnapshot
        )

        await expect(loadMapDataSnapshot()).resolves.toEqual(legacySnapshot)
        await expect(loadMapDataSnapshotRecord()).resolves.toEqual({
            apartments: legacySnapshot,
            shellApartmentIds: [7]
        })
    })

    it("invalidates divergent cached snapshots by shell apartment ids", async () => {
        const snapshot = [
            {
                id: 11,
                addressInput: "11 Example St",
                latitude: 40.72,
                longitude: -73.96,
                finalDecisionScore: 41,
                commuteMinutes: 19,
                POIDisplayRefreshedAt: null,
                CommuteRefreshedAt: null,
                GeocodedAt: null,
                poiPoints: [],
                routePolyline: null
            }
        ]

        await persistMapDataSnapshot(snapshot, [11])

        await expect(
            invalidateDivergentMapDataSnapshot([11, 12])
        ).resolves.toBe(false)
        await expect(loadMapDataSnapshot()).resolves.toEqual(snapshot)

        await expect(invalidateDivergentMapDataSnapshot([12])).resolves.toBe(
            true
        )
        expect(idbKeyvalMock.del).toHaveBeenCalledWith(
            "nycmetrostay.frontend.map-data.snapshot"
        )
        await expect(loadMapDataSnapshot()).resolves.toBeNull()
    })
})
