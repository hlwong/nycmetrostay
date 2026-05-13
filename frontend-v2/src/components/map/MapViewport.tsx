import polylineDecoder from "@mapbox/polyline"
import {
    CompassIcon,
    CrosshairSimpleIcon,
    MapPinIcon
} from "@phosphor-icons/react"
import type React from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { fetchMapData } from "@/api/client"
import { MapCenterController } from "@/components/map/MapCenterController"
import { MapComparisonFitEffect } from "@/components/map/MapComparisonFitEffect"
import { MapEmptySpaceHandler } from "@/components/map/MapEmptySpaceHandler"
import { MapSelectionSync } from "@/components/map/MapSelectionSync"
import { MapZoomTracker } from "@/components/map/MapZoomTracker"
import { POICircleMarker } from "@/components/map/POICircleMarker"
import { Button } from "@/components/ui/button"
import {
    Map as MapContainer,
    MapControlContainer,
    MapFullscreenControl,
    MapLayerGroup,
    MapLayers,
    MapLayersControl,
    MapMarker,
    MapMarkerClusterGroup,
    MapPolyline,
    MapPopup,
    MapTileLayer,
    MapZoomControl
} from "@/components/ui/map"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger
} from "@/components/ui/tooltip"
import { extractBorough, formatBedrooms, formatRent } from "@/lib/formatting"
import { getPOIColor } from "@/lib/poi-constants"
import type { Apartment, MapDataApartment, POIPoint } from "@/types"
import {
    buildApartmentMapsUrl,
    buildCommuteMapsUrl
} from "@/utils/google-maps-url"
import { PinScoreDial } from "./PinScoreDial"
import { POILegend } from "./POILegend"

/** Map raw Overpass POI types to the pin ring categories. */
const EMPTY_ARRAY: number[] = []

type MapViewportProps = {
    apartment: Apartment | null
    apartments: Apartment[]
    onSelectApartment: (id: number | null) => void
    pinsVisible: boolean
    onTogglePins?: () => void
    onRecenter: () => void
    zoom?: number
    onZoomChange?: (z: number) => void
    compareSelectedIds?: number[]
    onCompareAdd?: (id: number) => void
    onCompareRemove?: (id: number) => void
    onOpenViewMode?: (id: number) => void
    onOpenDetails?: (id: number) => void
    selectedApartmentId?: number | null
}

export function MapViewport({
    apartment,
    apartments,
    onSelectApartment,
    pinsVisible,
    onRecenter,
    zoom = 15,
    onZoomChange,
    compareSelectedIds: compareIds = EMPTY_ARRAY,
    onCompareAdd,
    onCompareRemove,
    onOpenDetails,
    selectedApartmentId
}: MapViewportProps) {
    const center: [number, number] = apartment
        ? [apartment.latitude, apartment.longitude]
        : [40.758, -73.9855]

    const getZoomDefaultRadius = useCallback((z: number) => {
        if (z >= 14) return 1600
        if (z >= 13) return 800
        return 400
    }, [])

    const [currentZoom, setCurrentZoom] = useState<number>(zoom)
    const [poiRadiusTier, setPoiRadiusTier] = useState<number>(() =>
        getZoomDefaultRadius(currentZoom)
    )

    // Map data fetch — POI points + route polylines from API
    const [mapDataByApartment, setMapDataByApartment] = useState<
        Map<number, MapDataApartment>
    >(new Map())

    useEffect(() => {
        let cancelled = false
        fetchMapData()
            .then(result => {
                if (cancelled) return
                const items = result.data
                if (!items || !Array.isArray(items)) return
                setMapDataByApartment(prev => {
                    const map = new Map(prev)
                    for (const item of items) {
                        map.set(item.id, item)
                    }
                    return map
                })
            })
            .catch(() => {
                // silently ignore — POI markers won't render
            })
        return () => {
            cancelled = true
        }
    }, [])

    // Re-fetch on apartment selection if data missing or stale (> 1 hour)
    useEffect(() => {
        if (selectedApartmentId == null) return

        const existing = mapDataByApartment.get(selectedApartmentId)

        // Determine if we need to fetch
        let needsFetch = !existing
        if (existing?.POIDisplayRefreshedAt) {
            const ageMs =
                Date.now() - new Date(existing.POIDisplayRefreshedAt).getTime()
            needsFetch = ageMs > 60 * 60 * 1000
        }

        if (!needsFetch) return

        let cancelled = false
        fetchMapData()
            .then(result => {
                if (cancelled) return
                const items = result.data
                if (!items || !Array.isArray(items)) return
                setMapDataByApartment(prev => {
                    const map = new Map(prev)
                    for (const item of items) {
                        map.set(item.id, item)
                    }
                    return map
                })
            })
            .catch(() => {})
        return () => {
            cancelled = true
        }
    }, [selectedApartmentId, mapDataByApartment.get])

    // Derive POI data for selected apartment
    const nearbyPOIs: POIPoint[] = apartment
        ? (mapDataByApartment.get(apartment.id)?.poiPoints ?? [])
        : []

    // Route polyline for selected apartment

    // Route polyline for selected apartment
    const routePositions = useMemo(() => {
        const rp = apartment
            ? mapDataByApartment.get(apartment.id)?.routePolyline
            : undefined
        if (!rp?.encoded) return undefined
        try {
            return polylineDecoder.decode(rp.encoded) as [number, number][]
        } catch {
            return undefined
        }
    }, [apartment, mapDataByApartment])

    const hasEnteredZone = currentZoom >= 14
    const [showPOIZone, setShowPOIZone] = useState(hasEnteredZone)

    useEffect(() => {
        const pane = document.querySelector(".leaflet-overlay-pane")
        if (hasEnteredZone) {
            queueMicrotask(() => setShowPOIZone(true))
            pane?.classList.remove("poi-zone-exit")
        } else {
            pane?.classList.add("poi-zone-exit")
            const timer = setTimeout(() => setShowPOIZone(false), 400)
            return () => clearTimeout(timer)
        }
    }, [hasEnteredZone])

    useEffect(() => {
        queueMicrotask(() =>
            setPoiRadiusTier(getZoomDefaultRadius(currentZoom))
        )
    }, [currentZoom, getZoomDefaultRadius])

    const canExpandRadius = currentZoom >= 13 && poiRadiusTier < 1600

    function handlePlusClick() {
        if (poiRadiusTier >= 1600) return
        setPoiRadiusTier(prev => {
            if (prev >= 1600) return 1600
            if (prev >= 800) return 1600
            return 800
        })
    }

    const categoryGroups = useMemo(() => {
        const groups: Record<
            string,
            { label: string; color: string; pois: POIPoint[] }
        > = {
            transit: {
                label: "Transit",
                color: getPOIColor("transit"),
                pois: []
            },
            dining: { label: "Dining", color: getPOIColor("dining"), pois: [] },
            shopping: {
                label: "Shopping",
                color: getPOIColor("shopping"),
                pois: []
            },
            parks: { label: "Parks", color: getPOIColor("parks"), pois: [] },
            healthcare: {
                label: "Healthcare",
                color: getPOIColor("healthcare"),
                pois: []
            },
            pharmacy: {
                label: "Pharmacy",
                color: getPOIColor("pharmacy"),
                pois: []
            }
        }

        if (!nearbyPOIs.length) return groups

        const filtered = nearbyPOIs.filter(
            poi => poi.distanceM <= poiRadiusTier
        )

        const categoryCaps: Record<string, number> = {}

        for (const poi of filtered) {
            let cat: string
            if (
                poi.type === "transit" ||
                poi.type === "subway" ||
                poi.type === "train" ||
                poi.type === "bus"
            ) {
                cat = "transit"
            } else if (
                poi.type === "dining" ||
                poi.type === "restaurant" ||
                poi.type === "coffee" ||
                poi.type === "bar"
            ) {
                cat = "dining"
            } else if (
                poi.type === "shopping" ||
                poi.type === "supermarket" ||
                poi.type === "grocery" ||
                poi.type === "bodega"
            ) {
                cat = "shopping"
            } else if (poi.type === "parks" || poi.type === "park") {
                cat = "parks"
            } else if (poi.type === "healthcare" || poi.type === "hospital") {
                cat = "healthcare"
            } else if (poi.type === "pharmacy") {
                cat = "pharmacy"
            } else if (poi.type === "gym" || poi.type === "tennis") {
                cat = "healthcare"
            } else if (
                poi.type === "library" ||
                poi.type === "museum" ||
                poi.type === "bookstore" ||
                poi.type === "airport"
            ) {
                cat = "shopping"
            } else {
                cat = "dining"
            }

            const current = categoryCaps[cat] ?? 0
            if (current < 10 || cat === "transit") {
                groups[cat].pois.push(poi)
                categoryCaps[cat] = current + 1
            }
        }

        return groups
    }, [nearbyPOIs, poiRadiusTier])

    const poizone = showPOIZone
    const poiShowLabels = currentZoom >= 14

    const [useMetric, setUseMetric] = useState(() => {
        if (typeof localStorage === "undefined") return false
        return localStorage.getItem("poi-units") === "metric"
    })

    const activeLayerGroupNames = useMemo(
        () =>
            Object.entries(categoryGroups).reduce<string[]>(
                (acc, [, group]) => {
                    if (group.pois.length > 0) acc.push(group.label)
                    return acc
                },
                []
            ),
        [categoryGroups]
    )

    const poiLayerGroups = useMemo(() => {
        if (!poizone) return null

        return Object.entries(categoryGroups).reduce<React.ReactNode[]>(
            (acc, [key, group]) => {
                if (group.pois.length === 0) return acc
                const isTransit = key === "transit"
                const markers = group.pois.map(poi => (
                    <POICircleMarker
                        key={`${key}-${poi.osmID}`}
                        poi={poi}
                        color={group.color}
                        showLabel={poiShowLabels}
                        useMetric={useMetric}
                    />
                ))

                acc.push(
                    <MapLayerGroup key={key} name={group.label}>
                        <MapMarkerClusterGroup
                            animateAddingMarkers={true}
                            spiderfyDistanceMultiplier={1.5}
                            maxClusterRadius={60}
                            spiderLegPolylineOptions={{
                                opacity: 0,
                                weight: 0
                            }}
                            polygonOptions={{
                                className:
                                    "fill-foreground/20 stroke-foreground/40 stroke-1"
                            }}
                            icon={count => (
                                <div
                                    className={
                                        isTransit
                                            ? "flex size-5 items-center justify-center rounded-full bg-muted-foreground/40 font-semibold text-[10px] text-white shadow-sm ring-1 ring-white/20"
                                            : "flex size-5 items-center justify-center rounded-full font-semibold text-[10px] text-white shadow-sm ring-1 ring-white/20"
                                    }
                                    style={
                                        isTransit
                                            ? undefined
                                            : {
                                                  backgroundColor: group.color
                                              }
                                    }
                                >
                                    {count}
                                </div>
                            )}
                        >
                            {markers}
                        </MapMarkerClusterGroup>
                    </MapLayerGroup>
                )
                return acc
            },
            []
        )
    }, [categoryGroups, poizone, poiShowLabels, useMetric])

    function handleRecenter() {
        if (!apartment) return
        setRecenterCounter(c => c + 1)
        onRecenter()
    }

    const [recenterCounter, setRecenterCounter] = useState(0)

    function toggleUnits() {
        setUseMetric(prev => {
            const next = !prev
            localStorage.setItem("poi-units", next ? "metric" : "imperial")
            return next
        })
    }

    const compareSet = new Set(compareIds)
    return (
        <div className="flex h-full flex-col overflow-hidden rounded-4xl bg-card shadow-md">
            <div className="relative flex-1">
                <div className="absolute inset-0 z-0">
                    <MapContainer center={center} zoom={zoom}>
                        <MapTileLayer
                            name="OSM"
                            darkUrl="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"
                        />
                        <MapFullscreenControl />
                        <MapZoomControl position="top-1 left-1" />

                        <MapEmptySpaceHandler
                            onDeselect={() => onSelectApartment(null)}
                        />
                        <MapZoomTracker
                            onZoomChange={z => {
                                setCurrentZoom(z)
                                onZoomChange?.(z)
                            }}
                        />
                        <MapCenterController
                            apartment={apartment}
                            trigger={recenterCounter}
                        />
                        <MapComparisonFitEffect
                            compareIds={compareIds}
                            apartments={apartments}
                        />
                        <MapSelectionSync
                            apartments={apartments}
                            onSelect={onSelectApartment}
                        />

                        {pinsVisible &&
                            apartments.reduce<React.ReactNode[]>(
                                (acc, item) => {
                                    if (
                                        item.latitude == null ||
                                        item.latitude === 0 ||
                                        !Number.isFinite(item.latitude) ||
                                        item.longitude == null ||
                                        item.longitude === 0 ||
                                        !Number.isFinite(item.longitude)
                                    )
                                        return acc
                                    acc.push(
                                        <MapMarker
                                            key={item.id}
                                            position={[
                                                item.latitude,
                                                item.longitude
                                            ]}
                                            zIndexOffset={1000}
                                            iconAnchor={[16, 16]}
                                            divIconClass="apartment-pin-icon"
                                            icon={
                                                <PinScoreDial
                                                    score={item.searchFitScore}
                                                    selected={
                                                        item.id ===
                                                        selectedApartmentId
                                                    }
                                                    zoom={zoom}
                                                    plusIndicatorVisible={
                                                        item.id ===
                                                            selectedApartmentId &&
                                                        canExpandRadius
                                                    }
                                                    onPlusClick={
                                                        handlePlusClick
                                                    }
                                                />
                                            }
                                            eventHandlers={{
                                                dblclick: () =>
                                                    onOpenDetails?.(item.id)
                                            }}
                                        >
                                            <MapPopup autoPan={false}>
                                                <div className="space-y-3">
                                                    <div>
                                                        <div className="font-semibold text-sm">
                                                            {item.addressInput}
                                                        </div>
                                                        <div className="text-muted-foreground text-xs">
                                                            {extractBorough(
                                                                item.addressNormalized
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-3 text-sm">
                                                        <span className="font-medium">
                                                            {formatRent(
                                                                item.rent
                                                            )}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            {formatBedrooms(
                                                                item.bedrooms
                                                            )}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            {item.bathrooms}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-muted-foreground text-xs">
                                                            {(() => {
                                                                const s =
                                                                    item
                                                                        .computed
                                                                        ?.nearestSubwayMinutes
                                                                const c =
                                                                    item
                                                                        .computed
                                                                        ?.commuteMinutes
                                                                if (
                                                                    s != null &&
                                                                    c != null
                                                                )
                                                                    return `${s}m subway / ${c}m commute`
                                                                if (s != null)
                                                                    return `${s}m subway`
                                                                if (c != null)
                                                                    return `${c}m commute`
                                                                return "—"
                                                            })()}
                                                        </span>
                                                        <Button
                                                            variant={
                                                                compareIds.includes(
                                                                    item.id
                                                                )
                                                                    ? "destructive"
                                                                    : "outline"
                                                            }
                                                            size="xs"
                                                            className="h-6 px-2 text-[11px]"
                                                            onClick={() => {
                                                                const isInSet =
                                                                    compareIds.includes(
                                                                        item.id
                                                                    )
                                                                if (isInSet) {
                                                                    onCompareRemove?.(
                                                                        item.id
                                                                    )
                                                                    toast.success(
                                                                        "Removed from comparison."
                                                                    )
                                                                } else if (
                                                                    compareIds.length <
                                                                    3
                                                                ) {
                                                                    onCompareAdd?.(
                                                                        item.id
                                                                    )
                                                                    toast.success(
                                                                        "Added to comparison."
                                                                    )
                                                                } else {
                                                                    toast.error(
                                                                        "Comparison set is full (max 3)."
                                                                    )
                                                                }
                                                            }}
                                                        >
                                                            {compareSet.has(
                                                                item.id
                                                            )
                                                                ? "− Remove"
                                                                : "+ Compare"}
                                                        </Button>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 pt-1">
                                                        <Tooltip>
                                                            <TooltipTrigger
                                                                asChild
                                                            >
                                                                <Button
                                                                    variant="outline"
                                                                    size="xs"
                                                                    className="h-6 px-2 text-[11px]"
                                                                    onClick={() => {
                                                                        const url =
                                                                            buildApartmentMapsUrl(
                                                                                item
                                                                            )
                                                                        if (url)
                                                                            window.open(
                                                                                url,
                                                                                "_blank",
                                                                                "noopener,noreferrer"
                                                                            )
                                                                    }}
                                                                >
                                                                    <MapPinIcon className="mr-1 size-2.5" />
                                                                    Maps
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent side="top">
                                                                Open location in
                                                                Google Maps
                                                            </TooltipContent>
                                                        </Tooltip>
                                                        <Tooltip>
                                                            <TooltipTrigger
                                                                asChild
                                                            >
                                                                <Button
                                                                    variant="outline"
                                                                    size="xs"
                                                                    className="h-6 px-2 text-[11px]"
                                                                    onClick={() => {
                                                                        const url =
                                                                            buildCommuteMapsUrl(
                                                                                item
                                                                            )
                                                                        if (url)
                                                                            window.open(
                                                                                url,
                                                                                "_blank",
                                                                                "noopener,noreferrer"
                                                                            )
                                                                        else
                                                                            toast.error(
                                                                                "No commute destination configured."
                                                                            )
                                                                    }}
                                                                >
                                                                    <CompassIcon className="mr-1 size-2.5" />
                                                                    Commute
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent side="top">
                                                                Get commute
                                                                directions to
                                                                configured
                                                                destination
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </div>
                                                </div>
                                            </MapPopup>
                                        </MapMarker>
                                    )
                                    return acc
                                },
                                []
                            )}

                        {poiLayerGroups && (
                            <MapLayers
                                defaultTileLayer="OSM"
                                defaultLayerGroups={activeLayerGroupNames}
                            >
                                {poiLayerGroups}
                                <MapLayersControl position="top-1 right-1" />
                            </MapLayers>
                        )}
                        {routePositions && routePositions.length > 0 && (
                            <>
                                <MapPolyline
                                    positions={routePositions}
                                    pathOptions={{
                                        color: "#3b82f6",
                                        weight: 3,
                                        opacity: 0.7
                                    }}
                                />
                                <MapMarker
                                    position={
                                        routePositions[
                                            routePositions.length - 1
                                        ]
                                    }
                                    zIndexOffset={900}
                                    iconAnchor={[10, 10]}
                                    divIconClass="commute-dest-icon"
                                    icon={
                                        <div className="flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-white shadow-md ring-2 ring-white">
                                            <CompassIcon className="size-2.5" />
                                            <span className="font-medium text-[10px] leading-none">
                                                Dest
                                            </span>
                                        </div>
                                    }
                                >
                                    <MapPopup>
                                        <div className="font-medium text-sm">
                                            Commute Destination
                                        </div>
                                    </MapPopup>
                                </MapMarker>
                            </>
                        )}
                    </MapContainer>
                </div>

                <MapControlContainer className="absolute right-3 bottom-3 z-20">
                    <Button
                        variant="secondary"
                        size="icon-sm"
                        className="border"
                        onClick={handleRecenter}
                        disabled={!apartment}
                        aria-label="Recenter on selected apartment"
                        title="Recenter"
                    >
                        <CrosshairSimpleIcon />
                    </Button>
                </MapControlContainer>

                <MapControlContainer className="absolute top-[72px] left-1 z-20">
                    <Button
                        variant="secondary"
                        size="icon-sm"
                        className="border font-medium text-[10px]"
                        onClick={toggleUnits}
                        aria-label="Toggle distance units"
                        title={
                            useMetric
                                ? "Switch to miles"
                                : "Switch to kilometers"
                        }
                    >
                        {useMetric ? "km" : "mi"}
                    </Button>
                </MapControlContainer>

                <MapControlContainer className="absolute bottom-3 left-3 z-20">
                    <POILegend />
                </MapControlContainer>
            </div>
        </div>
    )
}
