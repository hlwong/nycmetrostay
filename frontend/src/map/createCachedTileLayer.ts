import L from "leaflet"
import { readCachedTile, writeCachedTile } from "./tile-cache"

export function createCachedTileLayer(
    urlTemplate: string,
    options: L.TileLayerOptions = {}
): L.TileLayer {
    const configuredOptions = {
        ...options,
        createTile(this: L.TileLayer, coords: L.Coords, done: L.DoneCallback) {
            const tile = document.createElement("img")
            tile.alt = ""
            tile.setAttribute("role", "presentation")

            const tileUrl = this.getTileUrl(coords)
            void (async () => {
                try {
                    const cachedTile = await readCachedTile(tileUrl)
                    let sourceBlob: Blob

                    if (cachedTile != null) {
                        sourceBlob = cachedTile
                    } else {
                        const response = await fetch(tileUrl)
                        if (!response.ok) {
                            throw new Error(
                                `Tile request failed with status ${response.status}`
                            )
                        }
                        sourceBlob = await response.blob()
                        await writeCachedTile(tileUrl, sourceBlob)
                    }

                    const objectUrl = URL.createObjectURL(sourceBlob)
                    tile.onload = () => {
                        URL.revokeObjectURL(objectUrl)
                        done(undefined, tile)
                    }
                    tile.onerror = error => {
                        URL.revokeObjectURL(objectUrl)
                        done(
                            error instanceof Error
                                ? error
                                : new Error(String(error)),
                            tile
                        )
                    }
                    tile.src = objectUrl
                } catch (error) {
                    done(
                        error instanceof Error
                            ? error
                            : new Error(String(error)),
                        tile
                    )
                }
            })()

            return tile
        }
    } as unknown as L.TileLayerOptions

    return L.tileLayer(urlTemplate, configuredOptions)
}
