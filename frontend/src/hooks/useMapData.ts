import { useEffect, useMemo, useState } from "react"
import type { ApartmentSourceState, DataSource } from "../api"
import {
    emitOperationalTelemetry,
    refreshApartments,
    setOperationalFlowContext
} from "../api"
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

async function loadMapDataFromApi(): Promise<{
    apartments: MapDataApartment[]
    requestId: string | null
    ok: boolean
}> {
    let requestId: string | null = null
    const response = await fetch("/api/map-data")
    requestId = response.headers.get("X-Request-Id")
    if (!response.ok) {
        return { apartments: [], requestId, ok: false }
    }

    const payload = (await response.json()) as {
        data: MapDataApartment[] | null
    }
    if (!Array.isArray(payload.data)) {
        return { apartments: [], requestId, ok: false }
    }

    return { apartments: clone(payload.data), requestId, ok: true }
}

export function useMapData(enabled = true): UseMapDataReturn {
    const [apartments, setApartments] = useState<MapDataApartment[]>([])
    const [dataSource, setDataSource] = useState<DataSource>("demo")
    const [sourceState, setSourceState] = useState<ApartmentSourceState>("demo")
    const [loading, setLoading] = useState(enabled)
    const [refreshing, setRefreshing] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    useEffect(() => {
        if (!enabled) {
            return
        }

        let cancelled = false
        setOperationalFlowContext({ flow_name: "map_refresh" })

        async function load() {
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
                emitOperationalTelemetry({
                    event_name: "map_refresh",
                    flow_name: "map_refresh",
                    outcome: "fallback",
                    context: {
                        source_state: "cache"
                    }
                })
                setLoading(false)
                return
            }

            try {
                const {
                    apartments: apiData,
                    requestId,
                    ok
                } = await loadMapDataFromApi()
                if (cancelled) {
                    return
                }
                if (ok) {
                    await persistMapDataSnapshot(apiData)
                    setApartments(apiData)
                    setDataSource("api")
                    setSourceState("api")
                    emitOperationalTelemetry({
                        event_name: "map_refresh",
                        flow_name: "map_refresh",
                        outcome: "success",
                        request_id: requestId,
                        context: {
                            source_state: "api"
                        }
                    })
                } else {
                    const demoData = createDemoMapData()
                    setApartments(demoData)
                    setDataSource("demo")
                    setSourceState("demo")
                    setErrorMessage(
                        "Using demo map data until the backend map snapshot is available."
                    )
                    emitOperationalTelemetry({
                        event_name: "map_refresh",
                        flow_name: "map_refresh",
                        outcome: "fallback",
                        request_id: requestId,
                        context: {
                            source_state: "demo"
                        }
                    })
                }
            } catch {
                if (cancelled) {
                    return
                }
                const demoData = createDemoMapData()
                setApartments(demoData)
                setDataSource("demo")
                setSourceState("demo")
                setErrorMessage(
                    "Using demo map data until the backend map snapshot is available."
                )
                emitOperationalTelemetry({
                    event_name: "map_refresh",
                    flow_name: "map_refresh",
                    outcome: "fallback",
                    context: {
                        source_state: "demo"
                    }
                })
            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
                setOperationalFlowContext(null)
            }
        }

        void load()

        return () => {
            cancelled = true
            setOperationalFlowContext(null)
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
        setOperationalFlowContext({ flow_name: "map_refresh" })

        const refreshResult = await refreshApartments(mapApartmentIds, [
            "map_data"
        ])
        if (refreshResult.source !== "api") {
            setErrorMessage(
                "Failed to refresh map data. Showing the last snapshot."
            )
            emitOperationalTelemetry({
                event_name: "map_refresh",
                flow_name: "map_refresh",
                outcome: "fallback",
                request_id: refreshResult.requestId,
                context: {
                    apartment_count: mapApartmentIds.length,
                    source_state: refreshResult.sourceState
                }
            })
            setRefreshing(false)
            setOperationalFlowContext(null)
            return
        }

        try {
            const {
                apartments: apiData,
                requestId,
                ok
            } = await loadMapDataFromApi()
            if (ok) {
                await persistMapDataSnapshot(apiData)
                setApartments(apiData)
                setDataSource("api")
                setSourceState("api")
                emitOperationalTelemetry({
                    event_name: "map_refresh",
                    flow_name: "map_refresh",
                    outcome: "success",
                    request_id: requestId ?? refreshResult.requestId,
                    context: {
                        apartment_count: mapApartmentIds.length,
                        source_state: "api"
                    }
                })
            } else {
                setErrorMessage("Failed to reload map data after refresh.")
                emitOperationalTelemetry({
                    event_name: "map_refresh",
                    flow_name: "map_refresh",
                    outcome: "failure",
                    request_id: requestId ?? refreshResult.requestId,
                    context: {
                        apartment_count: mapApartmentIds.length,
                        source_state: "demo"
                    }
                })
            }
        } catch {
            setErrorMessage("Failed to reload map data after refresh.")
            emitOperationalTelemetry({
                event_name: "map_refresh",
                flow_name: "map_refresh",
                outcome: "failure",
                request_id: refreshResult.requestId,
                context: {
                    apartment_count: mapApartmentIds.length
                }
            })
        } finally {
            setRefreshing(false)
            setOperationalFlowContext(null)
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
