import { del, get, keys, set } from "idb-keyval"

export const TILE_CACHE_PREFIX = "nycmetrostay:tile:"
export const MAX_CACHED_TILES = 5000

type TileCacheEntry = {
    blob: Blob
    lastAccessedAt: number
}

function tileCacheKey(tileUrl: string): string {
    return `${TILE_CACHE_PREFIX}${tileUrl}`
}

export async function readCachedTile(tileUrl: string): Promise<Blob | null> {
    const entry = await get<TileCacheEntry>(tileCacheKey(tileUrl))
    if (!entry) {
        return null
    }

    await set(tileCacheKey(tileUrl), {
        blob: entry.blob,
        lastAccessedAt: Date.now()
    })
    return entry.blob
}

export async function writeCachedTile(
    tileUrl: string,
    blob: Blob
): Promise<void> {
    await set(tileCacheKey(tileUrl), {
        blob,
        lastAccessedAt: Date.now()
    })
    await trimTileCache()
}

export async function trimTileCache(
    maxEntries: number = MAX_CACHED_TILES
): Promise<void> {
    const cacheKeys = await keys()
    const tileKeys = cacheKeys.filter((key): key is string => {
        return typeof key === "string" && key.startsWith(TILE_CACHE_PREFIX)
    })

    if (tileKeys.length <= maxEntries) {
        return
    }

    const entries = await Promise.all(
        tileKeys.map(async key => {
            const entry = await get<TileCacheEntry>(key)
            return { entry, key }
        })
    )

    entries.sort(
        (left, right) =>
            (left.entry?.lastAccessedAt ?? 0) -
            (right.entry?.lastAccessedAt ?? 0)
    )

    const toRemove = entries.slice(0, entries.length - maxEntries)
    await Promise.all(toRemove.map(({ key }) => del(key)))
}
