import { useEffect, useMemo, useRef, useState } from "react"
import type { ApartmentSourceState, DataSource } from "../api"
import { refreshApartments } from "../api"
import { demoApartments } from "../data"
import {
    loadMapDataSnapshot,
    persistMapDataSnapshot
} from "../map/map-data-cache"
import type { MapDataApartment } from "../types"

interface UseMapDataReturn {
    apartments: MapDataApartment[]
    dataSource: DataSource
    sourceState: ApartmentSourceState
    loading: boolean
    refreshing: boolean
    errorMessage: string | null
    refreshMapData: () => Promise<void>
}

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T
}

function createDemoMapData(): MapDataApartment[] {
    return demoApartments
        .filter(
            apartment =>
                apartment.latitude != null && apartment.longitude != null
        )
        .map(apartment => ({
            id: apartment.id,
            addressInput: apartment.addressInput,
            latitude: apartment.latitude ?? 0,
            longitude: apartment.longitude ?? 0,
            finalDecisionScore:
                apartment.finalDecisionScore ?? apartment.searchFitScore ?? 0,
            commuteMinutes: apartment.computed.commuteMinutes,
            POIDisplayRefreshedAt: apartment.poiDisplayRefreshedAt,
            CommuteRefreshedAt: apartment.commuteRefreshedAt,
            GeocodedAt: apartment.geocodedAt,
            poiPoints: [],
            routePolyline: null
        }))
}

async function loadMapDataFromApi(): Promise<MapDataApartment[]> {
    const response = await fetch("/api/map-data")
    if (!response.ok) {
        throw new Error("Failed to load map data")
    }

    const payload = (await response.json()) as {
        data: MapDataApartment[] | null
    }
    if (!Array.isArray(payload.data)) {
        throw new Error("API returned non-array map data")
    }

    return clone(payload.data)
}

export function useMapData(enabled = true): UseMapDataReturn {
    const [apartments, setApartments] = useState<MapDataApartment[]>([])
    const [dataSource, setDataSource] = useState<DataSource>("demo")
    const [sourceState, setSourceState] = useState<ApartmentSourceState>("demo")
    const [loading, setLoading] = useState(enabled)
    const [refreshing, setRefreshing] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const hasLoadedRef = useRef(false)

    useEffect(() => {
        if (!enabled) {
            return
        }

        let cancelled = false

        async function load() {
            if (hasLoadedRef.current) {
                return
            }
            setLoading(true)
            setErrorMessage(null)

            const snapshot = await loadMapDataSnapshot()
            if (cancelled) {
                return
            }

            if (snapshot != null) {
                setApartments(snapshot)
                setDataSource("api")
                setSourceState("cache")
                hasLoadedRef.current = true
                setLoading(false)
                return
            }

            try {
                const apiData = await loadMapDataFromApi()
                if (cancelled) {
                    return
                }
                await persistMapDataSnapshot(apiData)
                setApartments(apiData)
                setDataSource("api")
                setSourceState("api")
                hasLoadedRef.current = true
            } catch {
                if (cancelled) {
                    return
                }
                const demoData = createDemoMapData()
                setApartments(demoData)
                setDataSource("demo")
                setSourceState("demo")
                hasLoadedRef.current = true
                setErrorMessage(
                    "Using demo map data until the backend map snapshot is available."
                )
            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
            }
        }

        void load()

        return () => {
            cancelled = true
        }
    }, [enabled])

    const mapApartmentIds = useMemo(
        () => apartments.map(apartment => apartment.id),
        [apartments]
    )

    async function refreshMapData() {
        if (mapApartmentIds.length === 0) {
            return
        }

        setRefreshing(true)
        setErrorMessage(null)

        const refreshResult = await refreshApartments(mapApartmentIds, [
            "map_data"
        ])
        if (refreshResult.source !== "api") {
            setErrorMessage(
                "Failed to refresh map data. Showing the last snapshot."
            )
            setRefreshing(false)
            return
        }

        try {
            const apiData = await loadMapDataFromApi()
            await persistMapDataSnapshot(apiData)
            setApartments(apiData)
            setDataSource("api")
            setSourceState("api")
        } catch {
            setErrorMessage("Failed to reload map data after refresh.")
        } finally {
            setRefreshing(false)
        }
    }

    return {
        apartments,
        dataSource,
        sourceState,
        loading,
        refreshing,
        errorMessage,
        refreshMapData
    }
}
