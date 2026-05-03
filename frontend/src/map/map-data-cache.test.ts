import { afterEach, describe, expect, it, vi } from "vitest"
import {
    invalidateMapDataSnapshot,
    loadMapDataSnapshot,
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
    it("loads, persists, and invalidates the cached snapshot", async () => {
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

        await persistMapDataSnapshot(snapshot)
        expect(idbKeyvalMock.set).toHaveBeenCalledWith(
            "nycmetrostay.frontend.map-data.snapshot",
            snapshot
        )

        const loaded = await loadMapDataSnapshot()
        expect(loaded).toEqual(snapshot)

        await invalidateMapDataSnapshot()
        expect(idbKeyvalMock.del).toHaveBeenCalledWith(
            "nycmetrostay.frontend.map-data.snapshot"
        )
        await expect(loadMapDataSnapshot()).resolves.toBeNull()
    })
})
