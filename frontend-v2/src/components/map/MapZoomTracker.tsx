import { useEffect } from "react"
import { useMap, useMapEvents } from "react-leaflet"

export function MapZoomTracker({
    onZoomChange
}: {
    onZoomChange: (z: number) => void
}) {
    const map = useMap()

    useEffect(() => {
        onZoomChange(map.getZoom())
    }, [onZoomChange, map.getZoom]) // eslint-disable-line react-hooks/exhaustive-deps

    useMapEvents({
        zoomend: () => {
            onZoomChange(map.getZoom())
        }
    })

    return null
}
