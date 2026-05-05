import { useEffect, useMemo, useRef } from "react"
import { useMapEvents } from "react-leaflet"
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
        baths: string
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
    selectedApartmentId?: string | null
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
    onOpenViewMode,
    selectedApartmentId
}: MapViewportProps) {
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
                {/* Map container */}
                <div className="absolute inset-0 z-10">
                    <Map center={center} zoom={zoom}>
                        <MapTileLayer name="OSM" />

                        <MapEmptySpaceHandler
                            onEmptySpaceClick={() =>
                                onSelectApartment(null)
                            }
                        />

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
                                            click: () =>
                                                handlePinClick(item.id)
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
                                position={[
                                    apartment.lat,
                                    apartment.lng
                                ]}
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
                                                        compareIds.length >= 3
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
