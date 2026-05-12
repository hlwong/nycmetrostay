import { useEffect } from "react"
import { useMap } from "react-leaflet"
import type { Apartment } from "@/types"

export function MapCenterController({
    apartment,
    trigger
}: {
    apartment: Apartment | null | undefined
    trigger: number
}) {
    const map = useMap()

    // biome-ignore lint/correctness/useExhaustiveDependencies: trigger needed for recenter; apartment covers id/lat/lng
    useEffect(() => {
        if (!apartment?.latitude || !apartment?.longitude) return
        map.flyTo([apartment.latitude, apartment.longitude], map.getZoom(), {
            duration: 0.8
        })
    }, [apartment, trigger, map])

    return null
}
