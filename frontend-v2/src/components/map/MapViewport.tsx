import { ArrowsInSimpleIcon, ArrowsOutSimpleIcon } from "@phosphor-icons/react"
import { useEffect, useMemo, useRef, useState } from "react"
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
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible"
// shadcn-map components
import { Map, MapMarker, MapTileLayer } from "@/components/ui/map"
import { Separator } from "@/components/ui/separator"
import { PropertyStatsBar } from "@/components/workspace/PropertyStatsBar"

// Our new pin component
import { PinScoreDial } from "./PinScoreDial"

type POICategory = "transit" | "dining" | "shopping" | "parks" | "healthcare"

const POI_COLORS: Record<POICategory, string> = {
    transit: "#3b82f6", // blue-500
    dining: "#f97316", // orange-500
    shopping: "#a855f7", // purple-500
    parks: "#22c55e", // green-500
    healthcare: "#ef4444" // red-500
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
        lat: number
        lng: number
        score: number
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
    const [selectedCardOpen, setSelectedCardOpen] = useState(false)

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
                                            click: () => handlePinClick(item.id)
                                        }}
                                    />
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

                {/* Selected apartment card overlay - bottom-left */}
                <Card className="absolute bottom-4 left-4 z-20 w-[min(100%,18rem)] sm:w-[min(20rem,calc(100%-2rem))] lg:w-[min(24rem,calc(100%-2rem))] border-border/80 bg-card shadow-md">
                    <CardHeader className="space-y-1.5 p-3">
                        <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                                <CardTitle className="text-sm">
                                    Selected apartment
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    {apartment.address}
                                </CardDescription>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <Badge
                                        variant="outline"
                                        className="px-2 py-0.5 text-[11px]"
                                    >
                                        Transit
                                    </Badge>
                                    <span>{apartment.transit}</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="shrink-0">
                                    {apartment.status}
                                </Badge>
                                <Button
                                    variant={
                                        compareIds.includes(apartment.id)
                                            ? "default"
                                            : "outline"
                                    }
                                    size="xs"
                                    className="shrink-0 text-[11px] h-6 px-2"
                                    disabled={compareIds.includes(apartment.id)}
                                    title={
                                        compareIds.includes(apartment.id)
                                            ? "Already in comparison set"
                                            : "+ Add to comparison"
                                    }
                                    onClick={() => {
                                        if (
                                            onCompareAdd &&
                                            !compareIds.includes(apartment.id)
                                        ) {
                                            if (compareIds.length >= 3) {
                                                toast.error(
                                                    "Comparison set is full (max 3). Remove an item first."
                                                )
                                            } else {
                                                onCompareAdd(apartment.id)
                                                toast.success(
                                                    "Added to comparison set."
                                                )
                                            }
                                        }
                                    }}
                                >
                                    {compareIds.includes(apartment.id)
                                        ? "✓ Compare"
                                        : "+ Compare"}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="shrink-0"
                                    aria-label={
                                        selectedCardOpen
                                            ? "Collapse selected apartment card"
                                            : "Expand selected apartment card"
                                    }
                                    title={
                                        selectedCardOpen
                                            ? "Collapse selected apartment card"
                                            : "Expand selected apartment card"
                                    }
                                    onClick={() =>
                                        setSelectedCardOpen(value => !value)
                                    }
                                >
                                    {selectedCardOpen ? (
                                        <ArrowsInSimpleIcon data-icon="inline-start" />
                                    ) : (
                                        <ArrowsOutSimpleIcon data-icon="inline-start" />
                                    )}
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <Collapsible
                        open={selectedCardOpen}
                        onOpenChange={setSelectedCardOpen}
                    >
                        <CollapsibleContent>
                            <CardContent className="grid gap-2.5 p-3 pt-0">
                                <PropertyStatsBar
                                    variant="bare"
                                    rent={`${apartment.rent.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}`}
                                    beds={apartment.beds}
                                    sqft={apartment.sqft}
                                />
                                <Separator />
                                <div className="flex flex-wrap gap-1.5">
                                    {apartment.amenities.map(amenity => (
                                        <Badge
                                            key={amenity}
                                            variant="outline"
                                            className="px-2 py-0.5 text-[11px]"
                                        >
                                            {amenity}
                                        </Badge>
                                    ))}
                                </div>
                            </CardContent>
                        </CollapsibleContent>
                    </Collapsible>
                </Card>
            </CardContent>
        </Card>
    )
}
