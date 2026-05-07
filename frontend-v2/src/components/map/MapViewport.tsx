import polylineDecoder from "@mapbox/polyline"
import { Compass, MapPin } from "@phosphor-icons/react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useMap, useMapEvents } from "react-leaflet"
import { toast } from "sonner"
import { fetchMapData } from "@/api/client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "@/components/ui/card"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger
} from "@/components/ui/tooltip"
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
    MapTileLayer
} from "@/components/ui/map"
import type { Apartment, MapDataApartment, POIPoint } from "@/types"
import {
    buildApartmentMapsUrl,
    buildCommuteMapsUrl,
    buildPOIMapsUrl
} from "@/utils/google-maps-url"
import { PinScoreDial } from "./PinScoreDial"
import { POILegend } from "./POILegend"

function MapEmptySpaceHandler({
    onEmptySpaceClick
}: {
    onEmptySpaceClick: () => void
}) {
    useMapEvents({
        click: e => {
            if (e.propagatedFrom) return
            onEmptySpaceClick()
        }
    })
    return null
}

function MapZoomTracker({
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

const POI_COLORS: Record<string, string> = {
    transit: "#3b82f6",
    subway: "#3b82f6",
    dining: "#f97316",
    restaurant: "#f97316",
    shopping: "#a855f7",
    supermarket: "#a855f7",
    pharmacy: "#22c55e",
    parks: "#22c55e",
    park: "#22c55e",
    healthcare: "#ef4444",
    hospital: "#ef4444"
}

const CATEGORY_LABELS: Record<string, string> = {
    transit: "Transit",
    subway: "Transit",
    dining: "Dining",
    restaurant: "Dining",
    shopping: "Shopping",
    supermarket: "Shopping",
    parks: "Parks",
    park: "Parks",
    healthcare: "Health",
    hospital: "Health",
    pharmacy: "Pharmacy"
}

function getPOIColor(type: string): string {
    return POI_COLORS[type] ?? "#6b7280"
}

function formatRent(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

function formatBedrooms(bedrooms: number): string {
    if (bedrooms === 0) return "Studio"
    if (bedrooms === 1) return "1BR"
    return `${bedrooms}BR`
}

function extractBorough(addressNormalized: string): string {
    const boroughs = [
        "Manhattan",
        "Brooklyn",
        "Queens",
        "Bronx",
        "Staten Island"
    ]
    for (const b of boroughs) {
        if (addressNormalized?.includes(b)) return b
    }
    return ""
}

type MapViewportProps = {
    apartment: Apartment | null
    apartments: Apartment[]
    onSelectApartment: (id: number | null) => void
    pinsVisible: boolean
    onTogglePins?: () => void
    onRecenter: () => void
    mapFocusLabel: string
    zoom?: number
    compareSelectedIds?: number[]
    onCompareAdd?: (id: number) => void
    onCompareRemove?: (id: number) => void
    onOpenViewMode?: (id: number) => void
    selectedApartmentId?: number | null
}

function POICircleMarker({
    poi,
    color,
    showLabel
}: {
    poi: POIPoint
    color: string
    showLabel?: boolean
}) {
    const label =
        CATEGORY_LABELS[poi.type] ??
        poi.type.charAt(0).toUpperCase() + poi.type.slice(1)
    const distance =
        poi.distanceM < 1000
            ? `${Math.round(poi.distanceM)}m`
            : `${(poi.distanceM / 1000).toFixed(1)}km`
    const mapsUrl = buildPOIMapsUrl(poi)

    return (
        <MapMarker
            position={[poi.latitude, poi.longitude]}
            divIconClass="poi-marker-icon"
            icon={
                <div className="flex items-center gap-1">
                    <div
                        className="size-3 shrink-0 rounded-full shadow-sm ring-1 ring-white"
                        style={{ backgroundColor: color }}
                    />
                    {showLabel && (
                        <span className="max-w-[100px] truncate whitespace-nowrap font-medium text-[10px] text-foreground/80">
                            {poi.name}
                        </span>
                    )}
                </div>
            }
        >
            <MapPopup>
                <div className="min-w-[140px] space-y-1.5">
                    <div className="flex items-center gap-1.5">
                        <div
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: color }}
                        />
                        <span className="font-medium text-sm leading-none">
                            {poi.name}
                        </span>
                    </div>
                    <div className="text-muted-foreground text-xs">
                        {distance} · {label}
                    </div>
                    {mapsUrl && (
                        <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 text-xs hover:text-blue-700 hover:underline"
                            onClick={e => e.stopPropagation()}
                        >
                            View on Google Maps
                        </a>
                    )}
                </div>
            </MapPopup>
        </MapMarker>
    )
}

function MapCenterController({
    apartment
}: {
    apartment: MapViewportProps["apartment"]
}) {
    const map = useMap()

    // biome-ignore lint/correctness/useExhaustiveDependencies: fly only on apt change
    useEffect(() => {
        if (!apartment) return
        map.flyTo([apartment.latitude, apartment.longitude], map.getZoom(), {
            duration: 0.8
        })
    }, [apartment?.id, map])

    return null
}

export function MapViewport({
    apartment,
    apartments,
    onSelectApartment,
    pinsVisible,
    onRecenter,
    mapFocusLabel,
    zoom = 15,
    compareSelectedIds: compareIds = [],
    onCompareAdd,
    onCompareRemove,
    onOpenViewMode,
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
    const [poiRadiusTier, setPoiRadiusTier] = useState<number>(
        getZoomDefaultRadius(currentZoom)
    )

    // Map data fetch — POI points + route polylines from API
    const [mapDataByApartment, setMapDataByApartment] = useState<
        Map<number, MapDataApartment>
    >(new Map())

    useEffect(() => {
        let cancelled = false
        fetchMapData()
            .then(items => {
                if (cancelled) return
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

    // Staleness check: re-fetch if POI data > 1 hour old on apartment selection
    useEffect(() => {
        if (selectedApartmentId == null) return
        const existing = mapDataByApartment.get(selectedApartmentId)
        if (!existing?.POIDisplayRefreshedAt) {
            // No POI data yet — fetch on initial mount handles this, skip
            return
        }
        const refreshedAt = new Date(existing.POIDisplayRefreshedAt).getTime()
        const ageMs = Date.now() - refreshedAt
        const oneHourMs = 60 * 60 * 1000
        if (ageMs <= oneHourMs) return

        let cancelled = false
        fetchMapData()
            .then(items => {
                if (cancelled) return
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
                // silently ignore
            })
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

    const shouldShowLegend =
        currentZoom >= 13 && !!selectedApartmentId && nearbyPOIs.length > 0
    const [showLegend, setShowLegend] = useState(shouldShowLegend)
    useEffect(() => {
        if (shouldShowLegend) {
            setShowLegend(true)
        } else {
            const timer = setTimeout(() => setShowLegend(false), 300)
            return () => clearTimeout(timer)
        }
    }, [shouldShowLegend])

    const hasEnteredZone = currentZoom >= 13
    const [showPOIZone, setShowPOIZone] = useState(hasEnteredZone)

    useEffect(() => {
        const pane = document.querySelector(".leaflet-overlay-pane")
        if (hasEnteredZone) {
            setShowPOIZone(true)
            pane?.classList.remove("poi-zone-exit")
        } else {
            pane?.classList.add("poi-zone-exit")
            const timer = setTimeout(() => setShowPOIZone(false), 400)
            return () => clearTimeout(timer)
        }
    }, [hasEnteredZone])

    useEffect(() => {
        setPoiRadiusTier(getZoomDefaultRadius(currentZoom))
    }, [currentZoom, getZoomDefaultRadius]) // eslint-disable-line react-hooks/exhaustive-deps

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
            if (poi.type === "transit" || poi.type === "subway") {
                cat = "transit"
            } else if (poi.type === "dining" || poi.type === "restaurant") {
                cat = "dining"
            } else if (poi.type === "shopping" || poi.type === "supermarket") {
                cat = "shopping"
            } else if (poi.type === "parks" || poi.type === "park") {
                cat = "parks"
            } else if (poi.type === "healthcare" || poi.type === "hospital") {
                cat = "healthcare"
            } else if (poi.type === "pharmacy") {
                cat = "pharmacy"
            } else {
                cat = "dining"
            }

            const current = categoryCaps[cat] ?? 0
            if (current < 3 || cat === "transit") {
                groups[cat].pois.push(poi)
                categoryCaps[cat] = current + 1
            }
        }

        return groups
    }, [nearbyPOIs, poiRadiusTier])

    const poizone = showPOIZone
    const poiShowLabels = currentZoom >= 14

    const poiLayerGroups = useMemo(() => {
        if (!poizone) return null

        return Object.entries(categoryGroups)
            .filter(([, group]) => group.pois.length > 0)
            .map(([key, group]) => {
                const isTransit = key === "transit"
                const markers = group.pois.map(poi => (
                    <POICircleMarker
                        key={`${key}-${poi.osmID}`}
                        poi={poi}
                        color={group.color}
                        showLabel={poiShowLabels}
                    />
                ))

                return (
                    <MapLayerGroup key={key} name={group.label}>
                        {isTransit ? (
                            <MapMarkerClusterGroup
                                animateAddingMarkers={true}
                                spiderfyDistanceMultiplier={1.5}
                                maxClusterRadius={60}
                                polygonOptions={{
                                    className:
                                        "fill-foreground/20 stroke-foreground/40 stroke-1"
                                }}
                                icon={count => (
                                    <div className="flex size-5 items-center justify-center rounded-full bg-muted-foreground/40 font-semibold text-[10px] text-white shadow-sm ring-1 ring-white/20">
                                        {count}
                                    </div>
                                )}
                            >
                                {markers}
                            </MapMarkerClusterGroup>
                        ) : (
                            markers
                        )}
                    </MapLayerGroup>
                )
            })
    }, [categoryGroups, poizone, poiShowLabels])

    function handleRecenter() {
        if (!apartment) return
        onRecenter()
        toast.success(`Centered on ${apartment.addressInput}`)
    }

    return (
        <Card className="flex h-full flex-col overflow-hidden">
            <CardHeader className="flex-row items-start justify-between gap-3 border-b px-4 py-3">
                <div className="space-y-1">
                    <CardTitle className="text-base">Map viewport</CardTitle>
                    <CardDescription>Interactive map view</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    {apartment && (
                        <Badge variant="secondary">
                            {apartment.searchFitScore} score
                        </Badge>
                    )}
                </div>
            </CardHeader>

            <CardContent className="relative min-h-96 flex-1 p-0">
                <div className="absolute inset-0 z-10">
                    <MapContainer center={center} zoom={zoom}>
                        <MapTileLayer name="OSM" />
                        <MapFullscreenControl />

                        <MapEmptySpaceHandler
                            onEmptySpaceClick={() => onSelectApartment(null)}
                        />
                        <MapZoomTracker onZoomChange={setCurrentZoom} />
                        <MapCenterController apartment={apartment} />

                        {pinsVisible &&
                            apartments
                                .filter(
                                    item =>
                                        item.latitude != null &&
                                        item.latitude !== 0 &&
                                        Number.isFinite(item.latitude) &&
                                        item.longitude != null &&
                                        item.longitude !== 0 &&
                                        Number.isFinite(item.longitude)
                                )
                                .map(item => {
                                    return (
                                        <MapMarker
                                            key={item.id}
                                            position={[
                                                item.latitude,
                                                item.longitude
                                            ]}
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
                                                click: () =>
                                                    onSelectApartment(item.id),
                                                dblclick: () =>
                                                    onOpenViewMode?.(item.id)
                                            }}
                                        />
                                    )
                                })}

                        {apartment &&
                            selectedApartmentId &&
                            apartment.id === selectedApartmentId && (
                                <MapPopup
                                    key={apartment.id}
                                    position={[
                                        apartment.latitude,
                                        apartment.longitude
                                    ]}
                                >
                                    <div className="space-y-3">
                                        <div>
                                            <div className="font-semibold text-sm">
                                                {apartment.addressInput}
                                            </div>
                                            <div className="text-muted-foreground text-xs">
                                                {extractBorough(
                                                    apartment.addressNormalized
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm">
                                            <span className="font-medium">
                                                {formatRent(apartment.rent)}
                                            </span>
                                            <span className="text-muted-foreground">
                                                {formatBedrooms(
                                                    apartment.bedrooms
                                                )}
                                            </span>
                                            <span className="text-muted-foreground">
                                                {apartment.bathrooms}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Badge
                                                    variant="secondary"
                                                    className="px-2 py-0.5 text-[11px]"
                                                >
                                                    {apartment.searchFitScore}
                                                </Badge>
                                                <span className="text-muted-foreground text-xs">
                                                    {(() => {
                                                        const s =
                                                            apartment.computed
                                                                ?.nearestSubwayMinutes
                                                        const c =
                                                            apartment.computed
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
                                            </div>
                                            <Button
                                                variant={
                                                    compareIds.includes(
                                                        apartment.id
                                                    )
                                                        ? "destructive"
                                                        : "outline"
                                                }
                                                size="xs"
                                                className="h-6 px-2 text-[11px]"
                                                disabled={false}
                                                onClick={() => {
                                                    const isInSet =
                                                        compareIds.includes(
                                                            apartment.id
                                                        )
                                                    if (isInSet) {
                                                        onCompareRemove?.(
                                                            apartment.id
                                                        )
                                                        toast.success(
                                                            "Removed from comparison."
                                                        )
                                                    } else if (
                                                        compareIds.length < 3
                                                    ) {
                                                        onCompareAdd?.(
                                                            apartment.id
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
                                                {compareIds.includes(
                                                    apartment.id
                                                )
                                                    ? "− Remove"
                                                    : "+ Compare"}
                                            </Button>
                                        </div>
                                        <div className="flex items-center gap-1.5 pt-1">
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button
                                                                variant="outline"
                                                                size="xs"
                                                                className="h-6 px-2 text-[11px]"
                                                                onClick={() => {
                                                                    const url =
                                                                        buildApartmentMapsUrl(
                                                                            apartment
                                                                        )
                                                                    if (url)
                                                                        window.open(
                                                                            url,
                                                                            "_blank",
                                                                            "noopener,noreferrer"
                                                                        )
                                                                }}
                                                            >
                                                                <MapPin className="mr-1 size-2.5" />
                                                                Maps
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="top">
                                                            Get commute
                                                            directions to
                                                            configured
                                                            destination
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipTrigger>
                                                <TooltipContent side="top">
                                                    Open location in Google Maps
                                                </TooltipContent>
                                            </Tooltip>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        size="xs"
                                                        className="h-6 px-2 text-[11px]"
                                                        onClick={() => {
                                                            const url =
                                                                buildCommuteMapsUrl(
                                                                    apartment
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
                                                        <Compass className="mr-1 size-2.5" />
                                                        Commute
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent side="top">
                                                    Get commute directions to
                                                    configured destination
                                                </TooltipContent>
                                            </Tooltip>
                                        </div>
                                    </div>
                                </MapPopup>
                            )}

                        {poiLayerGroups && (
                            <MapLayers
                                defaultTileLayer="OSM"
                                defaultLayerGroups={[
                                    "Transit",
                                    "Dining",
                                    "Shopping",
                                    "Parks",
                                    "Healthcare",
                                    "Pharmacy"
                                ]}
                            >
                                {poiLayerGroups}
                                <MapLayersControl position="top-1 right-1" />
                            </MapLayers>
                        )}
                        {routePositions && (
                            <MapPolyline
                                positions={routePositions}
                                pathOptions={{
                                    color: "#3b82f6",
                                    weight: 3,
                                    opacity: 0.7
                                }}
                            />
                        )}
                    </MapContainer>
                </div>

                <div className="absolute top-3 left-3 z-20">
                    <Badge variant="secondary" className="px-2 py-0.5 text-xs">
                        {mapFocusLabel}
                    </Badge>
                </div>

                {showLegend && (
                    <MapControlContainer
                        className={`absolute bottom-3 left-3 z-20 transition-opacity duration-300 ${
                            shouldShowLegend
                                ? "opacity-100"
                                : "pointer-events-none opacity-0"
                        }`}
                    >
                        <POILegend />
                    </MapControlContainer>
                )}

                <div className="absolute top-3 right-3 z-20 flex gap-1.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRecenter}
                    >
                        Recenter
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}
