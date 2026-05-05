import { useEffect, useMemo, useRef } from "react"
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
import { Map, MapMarker, MapPopup, MapTileLayer } from "@/components/ui/map"

import { PinScoreDial } from "./PinScoreDial"

type POICategory = "transit" | "dining" | "shopping" | "parks" | "healthcare"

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

interface POI {
    category: POICategory
    name: string
    lat: number
    lng: number
    distanceMeters: number
}

type MapViewportProps = {
    apartment: {
        id: string
        address: string
        neighborhood: string
        rent: number
        beds: string
        sqft: number
        score: number
        status: string
        transit: string
        note: string
        amenities: string[]
        lat: number
        lng: number
        nearbyPOIs?: POI[]
    }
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
}

function POICircleMarker({ poi, color }: { poi: POI; color: string }) {
    return (
        <MapMarker
            position={[poi.lat, poi.lng]}
            icon={
                <div
                    className="size-3 rounded-full ring-1 ring-white shadow-sm"
                    style={{ backgroundColor: color }}
                />
            }
        />
    )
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
    onOpenViewMode
}: MapViewportProps) {
    // Track drag state to prevent pin click on pan (task 4.3)
    const dragRef = useRef<{
        startX: number
        startY: number
        isDragging: boolean
    }>({
        startX: 0,
        startY: 0,
        isDragging: false
    })

    // Center the map on selected apartment
    const center = [apartment.lat, apartment.lng] as [number, number]

    // Filter POIs by radius tier based on zoom level
    const radiusTier = useMemo(() => {
        if (zoom >= 14) return 1600
        if (zoom >= 13) return 800
        return 400
    }, [zoom])

    const nearbyPOIs = useMemo(() => {
        if (!apartment.nearbyPOIs?.length) return []
        return apartment.nearbyPOIs.filter(
            poi => poi.distanceMeters <= radiusTier
        )
    }, [apartment.nearbyPOIs, radiusTier])

    function handleMapMouseDown(e: React.MouseEvent) {
        dragRef.current.startX = e.clientX
        dragRef.current.startY = e.clientY
        dragRef.current.isDragging = false
    }

    function handleMapMouseMove() {
        dragRef.current.isDragging = true
    }

    function handleMapMouseUp() {
        dragRef.current.isDragging = false
    }

    function handleEmptySpaceClick() {
        onSelectApartment(null)
    }

    // Click-timing refs for single/double-click detection (task 1.2)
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
            // Double click — deselect and open view mode
            if (pendingTimerRef.current[apartmentId]) {
                clearTimeout(pendingTimerRef.current[apartmentId])
                delete pendingTimerRef.current[apartmentId]
            }
            onSelectApartment(null)
            onOpenViewMode?.(apartmentId)
            // Reset timing for next double-click sequence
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
                    <Badge variant="secondary">{apartment.score} score</Badge>
                </div>
            </CardHeader>

            <CardContent className="relative min-h-0 flex-1 p-0">
                {/* Map container with empty-space click handler */}
                <div
                    className="absolute inset-0 z-10"
                    onMouseDown={handleMapMouseDown}
                    onMouseMove={handleMapMouseMove}
                    onMouseUp={handleMapMouseUp}
                    onClick={handleEmptySpaceClick}
                >
                    <Map center={center} zoom={zoom}>
                        <MapTileLayer name="OSM" />

                        {pinsVisible &&
                            apartments.map(item => {
                                return (
                                    <MapMarker
                                        key={item.id}
                                        position={[item.lat, item.lng]}
                                        iconAnchor={[16, 16]}
                                        icon={
                                            <PinScoreDial score={item.score} />
                                        }
                                        eventHandlers={{
                                            click: (e) => {
                                                handlePinClick(
                                                    item.id
                                                )
                                                // Re-open popup after
                                                // state change that might
                                                // close it
                                                setTimeout(() => {
                                                    try {
                                                        e.target.openPopup()
                                                    } catch {
                                                        // marker may have
                                                        // moved
                                                    }
                                                }, 50)
                                            }
                                        }}
                                    >
                                        <MapPopup>
                                            <div className="space-y-3">
                                                <div>
                                                    <div className="font-semibold text-sm">
                                                        {item.address}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {item.neighborhood}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3 text-sm">
                                                    <span className="font-medium">
                                                        {formatRent(
                                                            item.rent
                                                        )}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {item.beds}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {item.baths}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-[11px] px-2 py-0.5"
                                                        >
                                                            {item.score}
                                                        </Badge>
                                                        <span className="text-xs text-muted-foreground">
                                                            {item.transit}
                                                        </span>
                                                    </div>
                                                    <Button
                                                        variant={
                                                            compareIds.includes(
                                                                item.id
                                                            )
                                                                ? "default"
                                                                : "outline"
                                                        }
                                                        size="xs"
                                                        className="h-6 px-2 text-[11px]"
                                                        disabled={compareIds.includes(
                                                            item.id
                                                        )}
                                                        onClick={() => {
                                                            if (
                                                                onCompareAdd &&
                                                                !compareIds.includes(
                                                                    item.id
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
                                                                        item.id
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
                                    </MapMarker>
                                )
                            })}

                        {/* POI dots for selected apartment */}
                        {nearbyPOIs.map(poi => (
                            <POICircleMarker
                                key={`${poi.category}-${poi.name}`}
                                poi={poi}
                                color={POI_COLORS[poi.category]}
                            />
                        ))}
                    </Map>
                </div>

                {/* State label badge - top-left */}
                <div className="absolute top-3 left-3 z-20">
                    <Badge variant="secondary" className="text-xs px-2 py-0.5">
                        {mapFocusLabel}
                    </Badge>
                </div>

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
