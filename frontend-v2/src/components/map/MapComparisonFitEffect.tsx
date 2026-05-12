import type L from "leaflet"
import { useEffect, useRef } from "react"
import { useMap } from "react-leaflet"
import type { Apartment } from "@/types"

export function MapComparisonFitEffect({
    compareIds,
    apartments
}: {
    compareIds: number[]
    apartments: Apartment[]
}) {
    const map = useMap()
    const prevLenRef = useRef(compareIds.length)

    useEffect(() => {
        const prevLen = prevLenRef.current
        prevLenRef.current = compareIds.length

        if (compareIds.length < 2 || compareIds.length <= prevLen) return

        const idSet = new Set(compareIds)
        const coords = apartments
            .filter(
                a =>
                    idSet.has(a.id) &&
                    a.latitude != null &&
                    a.longitude != null &&
                    a.latitude !== 0 &&
                    a.longitude !== 0
            )
            .map(a => [a.latitude, a.longitude] as [number, number])

        if (coords.length < 2) return

        map.flyToBounds(coords as L.LatLngBoundsExpression, {
            padding: [50, 50],
            maxZoom: 14,
            duration: 0.6
        })
    }, [compareIds, apartments, map])

    return null
}
