import polylineDecoder from "@mapbox/polyline"
import {
    AirplaneIcon,
    BarbellIcon,
    BasketIcon,
    BookOpenIcon,
    BuildingIcon,
    BusIcon,
    CoffeeIcon,
    CompassIcon,
    CrosshairSimpleIcon,
    ForkKnifeIcon,
    GlobeIcon,
    HeartbeatIcon,
    MapPinIcon,
    MartiniIcon,
    PillIcon,
    ShoppingCartIcon,
    StorefrontIcon,
    TennisBallIcon,
    TrainIcon,
    TrainSimpleIcon,
    TreeEvergreenIcon
} from "@phosphor-icons/react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useMap, useMapEvents } from "react-leaflet"
import { toast } from "sonner"
import { fetchMapData } from "@/api/client"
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
import type { Apartment, MapDataApartment, POIPoint } from "@/types"
import {
    buildApartmentMapsUrl,
    buildCommuteMapsUrl,
    buildOSMPOIMapsUrl,
    buildPOIMapsUrl
} from "@/utils/google-maps-url"
import { PinScoreDial } from "./PinScoreDial"
import { POILegend } from "./POILegend"

/** Map raw Overpass POI types to the pin ring categories. */
const EMPTY_ARRAY: number[] = []

function MapEmptySpaceHandler({ onDeselect }: { onDeselect: () => void }) {
    const hadPopupRef = useRef(false)

    useMapEvents({
        popupopen: () => {
            hadPopupRef.current = true
        },
        click: e => {
            if (e.propagatedFrom) return
            if (hadPopupRef.current) {
                // First click: popup was open — Leaflet closes it natively.
                // Don't deselect yet.
                hadPopupRef.current = false
            } else {
                // Second click: no popup open — deselect.
                onDeselect()
            }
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
    train: "#3b82f6",
    bus: "#3b82f6",
    dining: "#f97316",
    restaurant: "#f97316",
    coffee: "#f97316",
    bar: "#f97316",
    shopping: "#a855f7",
    supermarket: "#a855f7",
    grocery: "#a855f7",
    bodega: "#a855f7",
    pharmacy: "#06b6d4",
    parks: "#22c55e",
    park: "#22c55e",
    library: "#22c55e",
    museum: "#22c55e",
    bookstore: "#a855f7",
    gym: "#ef4444",
    tennis: "#ef4444",
    healthcare: "#ef4444",
    hospital: "#ef4444",
    airport: "#a855f7"
}

const CATEGORY_LABELS: Record<string, string> = {
    transit: "Transit",
    subway: "Transit",
    train: "Transit",
    bus: "Transit",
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

const POI_ICONS: Record<string, React.ElementType> = {
    transit: TrainSimpleIcon,
    subway: TrainSimpleIcon,
    train: TrainIcon,
    bus: BusIcon,
    dining: ForkKnifeIcon,
    restaurant: ForkKnifeIcon,
    coffee: CoffeeIcon,
    bar: MartiniIcon,
    shopping: ShoppingCartIcon,
    supermarket: ShoppingCartIcon,
    grocery: BasketIcon,
    bodega: StorefrontIcon,
    pharmacy: PillIcon,
    parks: TreeEvergreenIcon,
    park: TreeEvergreenIcon,
    gym: BarbellIcon,
    tennis: TennisBallIcon,
    library: BookOpenIcon,
    museum: BuildingIcon,
    bookstore: BookOpenIcon,
    airport: AirplaneIcon,
    healthcare: HeartbeatIcon,
    hospital: HeartbeatIcon
}

export function getPOIColor(type: string): string {
    return POI_COLORS[type] ?? "#6b7280"
}

const rentFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
})
function formatRent(value: number) {
    return rentFormatter.format(value)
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
    zoom?: number
    onZoomChange?: (z: number) => void
    compareSelectedIds?: number[]
    onCompareAdd?: (id: number) => void
    onCompareRemove?: (id: number) => void
    onOpenViewMode?: (id: number) => void
    onOpenDetails?: (id: number) => void
    selectedApartmentId?: number | null
}

function POICircleMarker({
    poi,
    color,
    showLabel,
    useMetric
}: {
    poi: POIPoint
    color: string
    showLabel?: boolean
    useMetric: boolean
}) {
    const label =
        CATEGORY_LABELS[poi.type] ??
        poi.type.charAt(0).toUpperCase() + poi.type.slice(1)
    const distance = useMetric
        ? poi.distanceM < 1000
            ? `${Math.round(poi.distanceM)} m`
            : `${(poi.distanceM / 1000).toFixed(1)} km`
        : (() => {
              const miles = poi.distanceM / 1609.344
              return miles < 0.1
                  ? `${Math.round(poi.distanceM * 3.28084)} ft`
                  : `${miles.toFixed(1)} mi`
          })()
    const mapsUrl = buildPOIMapsUrl(poi)
    const Icon = POI_ICONS[poi.type]

    return (
        <MapMarker
            position={[poi.latitude, poi.longitude]}
            zIndexOffset={100}
            divIconClass="poi-marker-icon"
            icon={
                <div className="flex items-center gap-1">
                    {Icon ? (
                        <Icon
                            className="size-5 shrink-0"
                            style={{ color }}
                            weight="fill"
                        />
                    ) : (
                        <div
                            className="size-3 shrink-0 rounded-full shadow-sm ring-1 ring-white"
                            style={{ backgroundColor: color }}
                        />
                    )}
                    {showLabel && (
                        <span className="max-w-25 truncate whitespace-nowrap font-medium text-[10px] text-foreground/80">
                            {poi.name}
                        </span>
                    )}
                </div>
            }
        >
            <MapPopup>
                <div className="min-w-35 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                        {Icon ? (
                            <Icon
                                className="size-5 shrink-0"
                                style={{ color }}
                                weight="fill"
                            />
                        ) : (
                            <div
                                className="size-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: color }}
                            />
                        )}
                        <span className="font-medium text-sm leading-none">
                            {poi.name}
                        </span>
                    </div>
                    <div className="text-muted-foreground text-xs">
                        {distance} · {label}
                    </div>
                    {mapsUrl && (
                        <div className="flex items-center gap-2 pt-0.5">
                            <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-600 text-xs hover:text-blue-700 hover:underline"
                                onClick={e => e.stopPropagation()}
                            >
                                <MapPinIcon className="size-3" />
                                Maps
                            </a>
                            <a
                                href={buildOSMPOIMapsUrl(poi)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-green-600 text-xs hover:text-green-700 hover:underline"
                                onClick={e => e.stopPropagation()}
                            >
                                <GlobeIcon className="size-3" />
                                OSM
                            </a>
                        </div>
                    )}
                </div>
            </MapPopup>
        </MapMarker>
    )
}

function MapCenterController({
    apartment,
    trigger
}: {
    apartment: MapViewportProps["apartment"]
    trigger: number
}) {
    const map = useMap()

    // biome-ignore lint/correctness/useExhaustiveDependencies: trigger needed for recenter; apartment covers id/lat/lng
    useEffect(() => {
        if (!apartment) return
        map.flyTo([apartment.latitude, apartment.longitude], map.getZoom(), {
            duration: 0.8
        })
    }, [apartment, trigger, map])

    return null
}

function MapComparisonFitEffect({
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

        // Only trigger when comparison set grows (not shrinks) and has 2+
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

function MapSelectionSync({
    apartments,
    onSelect
}: {
    apartments: Apartment[]
    onSelect: (id: number | null) => void
}) {
    const lookupRef = useRef<Map<string, number>>(new Map())

    useEffect(() => {
        const map = new Map<string, number>()
        for (const a of apartments) {
            if (
                a.latitude != null &&
                a.longitude != null &&
                a.latitude !== 0 &&
                a.longitude !== 0
            ) {
                map.set(
                    `${a.latitude.toFixed(6)},${a.longitude.toFixed(6)}`,
                    a.id
                )
            }
        }
        lookupRef.current = map
    }, [apartments])

    useMapEvents({
        popupopen: e => {
            const popup = e.popup as unknown as {
                _source?: { getLatLng?: () => { lat: number; lng: number } }
            }
            const marker = popup._source
            if (!marker?.getLatLng) return
            const ll = marker.getLatLng()
            if (!ll) return
            const key = `${ll.lat.toFixed(6)},${ll.lng.toFixed(6)}`
            const id = lookupRef.current.get(key)
            console.log("MapSelectionSync", {
                key,
                id,
                mapSize: lookupRef.current.size
            })
            if (id != null) onSelect(id)
        }
        // popupclose intentionally does NOT deselect — selection persists
        // until user clicks empty map space (handled by MapEmptySpaceHandler)
    })
    return null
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
                        {routePositions && (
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

                <MapControlContainer className="absolute bottom-3 left-3 z-20 flex flex-col gap-2">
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
                    <POILegend />
                </MapControlContainer>
            </div>
        </div>
    )
}
