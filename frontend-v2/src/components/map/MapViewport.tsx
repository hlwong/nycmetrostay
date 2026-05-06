import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useMap, useMapEvents } from "react-leaflet"
import { toast } from "sonner"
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
    Map as MapContainer,
    MapMarker,
    MapMarkerClusterGroup,
    MapPopup,
    MapTileLayer,
    MapTooltip
} from "@/components/ui/map"

import type { NearbyPOI, POICategory } from "@/types"
import { PinScoreDial } from "./PinScoreDial"
import { POILegend } from "./POILegend"

function MapEmptySpaceHandler({
    onEmptySpaceClick
}: {
    onEmptySpaceClick: () => void
}) {
    useMapEvents({
        click: e => {
            // Leaflet propagates click events from child layers (markers) to the map.
            // If e.propagatedFrom is set, the click was on a marker, not empty space.
            // We only want to deselect on genuine empty-space clicks.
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

const POI_COLORS: Record<POICategory, string> = {
    transit: "#3b82f6", // blue-500
    dining: "#f97316", // orange-500
    shopping: "#a855f7", // purple-500
    parks: "#22c55e", // green-500
    healthcare: "#ef4444" // red-500
}

function formatRent(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

type MapViewportProps = {
    apartment: {
        id: string
        address: string
        neighborhood: string
        rent: number
        beds: string
        baths: string
        sqft: number
        score: number
        status: string
        transit: string
        note: string
        amenities: string[]
        lat: number
        lng: number
        nearbyPOIs?: NearbyPOI[]
    } | null
    apartments: Array<{
        id: string
        address: string
        neighborhood: string
        rent: number
        beds: string
        baths: string
        sqft: number
        score: number
        status: string
        transit: string
        lat: number
        lng: number
        amenities: string[]
    }>
    onSelectApartment: (id: string | null) => void
    pinsVisible: boolean
    onTogglePins: () => void
    onRecenter: () => void
    mapFocusLabel: string
    zoom?: number
    compareSelectedIds?: string[]
    onCompareAdd?: (id: string) => void
    onOpenViewMode?: (id: string) => void
    selectedApartmentId?: string | null
}

function POICircleMarker({
    poi,
    color,
    showLabel
}: {
    poi: NearbyPOI
    color: string
    showLabel?: boolean
}) {
    return (
        <MapMarker
            pane="overlayPane"
            position={[poi.lat, poi.lng]}
            icon={
                <div className="flex items-center gap-1">
                    <div
                        className="size-3 shrink-0 rounded-full ring-1 ring-white shadow-sm"
                        style={{ backgroundColor: color }}
                    />
                    {showLabel && (
                        <span className="max-w-[100px] truncate text-[10px] font-medium text-foreground/80 whitespace-nowrap">
                            {poi.name}
                        </span>
                    )}
                </div>
            }
        >
            <MapTooltip side="top" sideOffset={8}>
                <div className="text-xs">
                    <span className="font-medium">{poi.name}</span>
                    <span className="text-muted-foreground">
                        {" · "}
                        {poi.distanceMeters < 1000
                            ? `${poi.distanceMeters}m`
                            : `${(poi.distanceMeters / 1000).toFixed(1)}km`}
                    </span>
                </div>
            </MapTooltip>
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
        map.flyTo([apartment.lat, apartment.lng], map.getZoom(), {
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
    onTogglePins,
    onRecenter,
    mapFocusLabel,
    zoom = 15,
    compareSelectedIds: compareIds = [],
    onCompareAdd,
    onOpenViewMode,
    selectedApartmentId
}: MapViewportProps) {
    // Center the map on selected apartment, or NYC center when nothing selected
    const center: [number, number] = apartment
        ? [apartment.lat, apartment.lng]
        : [40.758, -73.9855]

    // Radius tier: hybrid zoom-derived + interactive expansion
    const getZoomDefaultRadius = useCallback((z: number) => {
        if (z >= 14) return 1600
        if (z >= 13) return 800
        return 400
    }, [])

    const [currentZoom, setCurrentZoom] = useState<number>(zoom)
    const [poiRadiusTier, setPoiRadiusTier] = useState<number>(
        getZoomDefaultRadius(currentZoom)
    )

    // Delayed legend exit — stays visible during quick apartment switches
    const shouldShowLegend =
        pinsVisible &&
        currentZoom >= 13 &&
        selectedApartmentId &&
        apartment?.nearbyPOIs &&
        apartment.nearbyPOIs.length > 0
    const [showLegend, setShowLegend] = useState(shouldShowLegend)
    useEffect(() => {
        if (shouldShowLegend) {
            setShowLegend(true)
        } else {
            const timer = setTimeout(() => setShowLegend(false), 300)
            return () => clearTimeout(timer)
        }
    }, [shouldShowLegend])

    // Smooth POI zone transitions — CSS fades overlay pane, delayed state
    // prevents premature DOM removal while the transition plays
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

    // Reset radius on selection change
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

    // Derive POI sets and limits
    const { transitPOIs, otherPOIs } = useMemo(() => {
        if (!apartment?.nearbyPOIs?.length) {
            return { transitPOIs: [], otherPOIs: [] }
        }

        const filtered = apartment.nearbyPOIs.filter(
            poi => poi.distanceMeters <= poiRadiusTier
        )

        const transit: NearbyPOI[] = []
        const other: NearbyPOI[] = []
        const categoryCounts: Record<string, number> = {}

        for (const poi of filtered) {
            if (poi.category === "transit") {
                transit.push(poi)
            } else {
                const count = categoryCounts[poi.category] ?? 0
                if (count < 3) {
                    other.push(poi)
                    categoryCounts[poi.category] = count + 1
                }
            }
        }

        return { transitPOIs: transit, otherPOIs: other }
    }, [apartment?.nearbyPOIs, poiRadiusTier])

    // Memoized POI markers — only re-create when crossing zoom-13 threshold or POI data changes
    const poizone = showPOIZone
    const poiShowLabels = currentZoom >= 14

    const poiMarkersMemo = useMemo(() => {
        if (!pinsVisible || !poizone) return null

        return (
            <>
                {transitPOIs.length > 0 && (
                    <MapMarkerClusterGroup
                        animateAddingMarkers={true}
                        spiderfyDistanceMultiplier={1.5}
                        maxClusterRadius={60}
                        polygonOptions={{
                            className:
                                "fill-foreground/20 stroke-foreground/40 stroke-1"
                        }}
                        icon={count => (
                            <div className="flex size-5 items-center justify-center rounded-full bg-muted-foreground/40 text-[10px] font-semibold text-white shadow-sm ring-1 ring-white/20">
                                {count}
                            </div>
                        )}
                    >
                        {transitPOIs.map(poi => (
                            <POICircleMarker
                                key={`transit-${poi.name}`}
                                poi={poi}
                                color={POI_COLORS.transit}
                                showLabel={poiShowLabels}
                            />
                        ))}
                    </MapMarkerClusterGroup>
                )}

                {otherPOIs.map(poi => (
                    <POICircleMarker
                        key={`${poi.category}-${poi.name}`}
                        poi={poi}
                        color={POI_COLORS[poi.category]}
                    />
                ))}
            </>
        )
    }, [pinsVisible, poiShowLabels, transitPOIs, otherPOIs, poizone])

    // Click-timing refs for single/double-click detection
    const lastClickTimeRef = useRef<Record<string, number>>({})
    const pendingTimerRef = useRef<
        Record<string, ReturnType<typeof setTimeout>>
    >({})

    function handlePinClick(apartmentId: string) {
        const now = Date.now()
        const lastTime = lastClickTimeRef.current[apartmentId] ?? 0
        const gap = now - lastTime

        if (gap > 300) {
            // Single click — select the apartment
            onSelectApartment(apartmentId)
            lastClickTimeRef.current[apartmentId] = now

            // Schedule cleanup to reset after gap window closes
            const timer = window.setTimeout(() => {
                delete lastClickTimeRef.current[apartmentId]
            }, 320)
            pendingTimerRef.current[apartmentId] = timer
        } else if (gap <= 300) {
            // Double click — open view mode
            if (pendingTimerRef.current[apartmentId]) {
                clearTimeout(pendingTimerRef.current[apartmentId])
                delete pendingTimerRef.current[apartmentId]
            }
            onOpenViewMode?.(apartmentId)
            lastClickTimeRef.current[apartmentId] = now
            window.setTimeout(() => {
                delete lastClickTimeRef.current[apartmentId]
            }, 320)
        }
    }

    // Clean up pending timers on unmount
    useEffect(() => {
        return () => {
            Object.values(pendingTimerRef.current).forEach(clearTimeout)
        }
    }, [])

    function handleRecenter() {
        if (!apartment) return
        onRecenter()
        toast.success(`Centered on ${apartment.address}`)
    }

    return (
        <Card className="flex h-full flex-col overflow-hidden">
            <CardHeader className="flex-row items-start justify-between gap-3 border-b py-3 px-4">
                <div className="space-y-1">
                    <CardTitle className="text-base">Map viewport</CardTitle>
                    <CardDescription>
                        Quiet context surface. Keep it wide and low-noise.
                    </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    {apartment && (
                        <Badge variant="secondary">
                            {apartment.score} score
                        </Badge>
                    )}
                </div>
            </CardHeader>

            <CardContent className="relative min-h-0 flex-1 p-0">
                {/* Map container */}
                <div className="absolute inset-0 z-10">
                    <MapContainer center={center} zoom={zoom}>
                        <MapTileLayer name="OSM" />

                        <MapEmptySpaceHandler
                            onEmptySpaceClick={() => onSelectApartment(null)}
                        />
                        <MapZoomTracker onZoomChange={setCurrentZoom} />
                        <MapCenterController apartment={apartment} />

                        {pinsVisible &&
                            apartments.map(item => {
                                return (
                                    <MapMarker
                                        key={item.id}
                                        position={[item.lat, item.lng]}
                                        iconAnchor={[16, 16]}
                                        icon={
                                            <PinScoreDial
                                                score={item.score}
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
                                                onPlusClick={handlePlusClick}
                                            />
                                        }
                                        eventHandlers={{
                                            click: () => handlePinClick(item.id)
                                        }}
                                    />
                                )
                            })}

                        {/* Popup for selected apartment — only show when truly selected, not fallback */}
                        {apartment &&
                            selectedApartmentId &&
                            apartment.id === selectedApartmentId && (
                                <MapPopup
                                    key={apartment.id}
                                    position={[apartment.lat, apartment.lng]}
                                >
                                    <div className="space-y-3">
                                        <div>
                                            <div className="font-semibold text-sm">
                                                {apartment.address}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {apartment.neighborhood}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm">
                                            <span className="font-medium">
                                                {formatRent(apartment.rent)}
                                            </span>
                                            <span className="text-muted-foreground">
                                                {apartment.beds}
                                            </span>
                                            <span className="text-muted-foreground">
                                                {apartment.baths}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Badge
                                                    variant="secondary"
                                                    className="text-[11px] px-2 py-0.5"
                                                >
                                                    {apartment.score}
                                                </Badge>
                                                <span className="text-xs text-muted-foreground">
                                                    {apartment.transit}
                                                </span>
                                            </div>
                                            <Button
                                                variant={
                                                    compareIds.includes(
                                                        apartment.id
                                                    )
                                                        ? "default"
                                                        : "outline"
                                                }
                                                size="xs"
                                                className="h-6 px-2 text-[11px]"
                                                disabled={compareIds.includes(
                                                    apartment.id
                                                )}
                                                onClick={() => {
                                                    if (
                                                        onCompareAdd &&
                                                        !compareIds.includes(
                                                            apartment.id
                                                        )
                                                    ) {
                                                        if (
                                                            compareIds.length >=
                                                            3
                                                        ) {
                                                            toast.error(
                                                                "Comparison set is full (max 3)."
                                                            )
                                                        } else {
                                                            onCompareAdd(
                                                                apartment.id
                                                            )
                                                            toast.success(
                                                                "Added to comparison."
                                                            )
                                                        }
                                                    }
                                                }}
                                            >
                                                + Compare
                                            </Button>
                                        </div>
                                    </div>
                                </MapPopup>
                            )}

                        {/* Memoized POI markers — only re-create on threshold crossing */}
                        {poiMarkersMemo}
                    </MapContainer>
                </div>

                {/* State label badge - top-left */}
                <div className="absolute top-3 left-3 z-20">
                    <Badge variant="secondary" className="text-xs px-2 py-0.5">
                        {mapFocusLabel}
                    </Badge>
                </div>

                {/* POI legend - bottom-left — delayed exit for smooth apartment switching */}
                {showLegend && (
                    <div
                        className={`absolute bottom-3 left-3 z-20 transition-opacity duration-300 ${
                            shouldShowLegend
                                ? "opacity-100"
                                : "opacity-0 pointer-events-none"
                        }`}
                    >
                        <POILegend />
                    </div>
                )}

                {/* Controls - top-right */}
                <div className="absolute top-3 right-3 z-20 flex gap-1.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRecenter}
                    >
                        Recenter
                    </Button>
                    <Button variant="outline" size="sm" onClick={onTogglePins}>
                        {pinsVisible ? "Hide pins" : "Show pins"}
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}
