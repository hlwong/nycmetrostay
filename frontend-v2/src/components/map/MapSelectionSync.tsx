import { useEffect, useRef } from "react"
import { useMapEvents } from "react-leaflet"
import type { Apartment } from "@/types"

export function MapSelectionSync({
    apartments,
    onSelect
}: {
    apartments: Apartment[]
    onSelect: (id: number | null) => void
}) {
    const lookupRef = useRef<Map<string, number>>(new Map())

    useEffect(() => {
        const map = new Map<string, number>()
        for (const a of apartments) {
            if (
                a.latitude != null &&
                a.longitude != null &&
                a.latitude !== 0 &&
                a.longitude !== 0
            ) {
                map.set(
                    `${a.latitude.toFixed(6)},${a.longitude.toFixed(6)}`,
                    a.id
                )
            }
        }
        lookupRef.current = map
    }, [apartments])

    useMapEvents({
        popupopen: e => {
            const popup = e.popup as unknown as {
                _source?: { getLatLng?: () => { lat: number; lng: number } }
            }
            const marker = popup._source
            if (!marker?.getLatLng) return
            const ll = marker.getLatLng()
            if (!ll) return
            const key = `${ll.lat.toFixed(6)},${ll.lng.toFixed(6)}`
            const id = lookupRef.current.get(key)
            if (id != null) onSelect(id)
        }
    })
    return null
}
