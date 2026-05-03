import { decode } from "@googlemaps/polyline-codec"
import L from "leaflet"
import { createPortal } from "react-dom"
import { useEffect, useMemo, useRef, useState } from "react"
import type { DataSource } from "../api"
import { useMapData } from "../hooks/useMapData"
import { createCachedTileLayer } from "../map/createCachedTileLayer"
import { getFreshnessBandFromApartment } from "../map/freshness"
import type {
    Apartment,
    DrawerMode,
    MapDataApartment,
    MapDetailMode,
    MapPoiCategory
} from "../types"

const POI_CATEGORIES: Array<{
    category: MapPoiCategory
    label: string
    color: string
}> = [
    { category: "grocery", label: "Grocery", color: "#2fbf71" },
    { category: "pharmacy", label: "Pharmacy", color: "#4a8cff" },
    { category: "coffee", label: "Coffee", color: "#8b5a2b" },
    { category: "restaurant", label: "Restaurant", color: "#f59e0b" },
    { category: "gym", label: "Gym", color: "#ef4444" },
    { category: "park", label: "Park", color: "#14b8a6" },
    { category: "bar", label: "Bar", color: "#a855f7" },
    { category: "subway", label: "Subway", color: "#6b7280" }
]

const DEFAULT_POI_TOGGLES: Record<MapPoiCategory, boolean> = {
    grocery: true,
    pharmacy: true,
    coffee: true,
    restaurant: true,
    gym: false,
    park: false,
    bar: false,
    subway: true
}

const DEFAULT_MAP_CENTER: L.LatLngExpression = [40.7359, -73.99]
const DEFAULT_MAP_ZOOM = 12

type MapTabProps = {
    apartments: Apartment[]
    dataSource: DataSource
    loading: boolean
    onOpenDrawer: (mode: DrawerMode, apartmentId?: number) => void
    onCloseDrawer: () => void
    visible?: boolean
    activeApartmentId?: number | null
}

type MapPoint = { x: number; y: number }

type PoiSelection = {
    apartmentId: number
    pointId: number
}

function formatScore(score: number | null | undefined): string {
    if (score == null || Number.isNaN(score)) {
        return "—"
    }
    return String(score)
}

function formatPoiWalkMinutes(distanceM: number): number {
    return Math.max(1, Math.round(distanceM / 80))
}

function formatPoiLabel(category: MapPoiCategory): string {
    return (
        POI_CATEGORIES.find(entry => entry.category === category)?.label ??
        category
    )
}

function formatSourceState(sourceState: string): string {
    switch (sourceState) {
        case "api":
            return "Backend-connected"
        case "cache":
            return "Cached browser snapshot"
        case "demo":
            return "Demo fallback"
        default:
            return "Unknown"
    }
}

function computeBounds(
    apartments: MapDataApartment[]
): [[number, number], [number, number]] | null {
    if (apartments.length === 0) {
        return null
    }

    let north = -90
    let south = 90
    let east = -180
    let west = 180

    for (const apartment of apartments) {
        north = Math.max(north, apartment.latitude)
        south = Math.min(south, apartment.latitude)
        east = Math.max(east, apartment.longitude)
        west = Math.min(west, apartment.longitude)
    }

    if (north === south && east === west) {
        const delta = 0.01
        return [
            [south - delta, west - delta],
            [north + delta, east + delta]
        ]
    }

    return [
        [south, west],
        [north, east]
    ]
}

function computeViewportTarget(
    apartments: MapDataApartment[],
    activeApartmentId: number | null
): [[number, number], [number, number]] | null {
    if (activeApartmentId != null) {
        const activeApartment = apartments.find(
            apartment => apartment.id === activeApartmentId
        )
        if (activeApartment != null) {
            return computeBounds([activeApartment])
        }
    }

    return computeBounds(apartments)
}

function buildPath(points: MapPoint[]): string {
    return points
        .map(
            (point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
        )
        .join(" ")
}

function projectPoint(
    map: L.Map,
    latitude: number,
    longitude: number
): MapPoint {
    const projected = map.latLngToContainerPoint([latitude, longitude])
    return { x: projected.x, y: projected.y }
}

function getRadiusPixels(
    map: L.Map,
    latitude: number,
    longitude: number,
    radiusMeters: number
): number {
    const center = projectPoint(map, latitude, longitude)
    const sampleLongitude = longitude + 0.01
    const sample = projectPoint(map, latitude, sampleLongitude)
    const sampleDistance = map.distance(
        [latitude, longitude],
        [latitude, sampleLongitude]
    )

    if (sampleDistance <= 0) {
        return 0
    }

    const pixelDistance = Math.hypot(sample.x - center.x, sample.y - center.y)
    return radiusMeters * (pixelDistance / sampleDistance)
}

function getPoiColor(category: MapPoiCategory): string {
    return (
        POI_CATEGORIES.find(entry => entry.category === category)?.color ??
        "#6b7280"
    )
}

function getPinScale(mode: MapDetailMode): number {
    switch (mode) {
        case "territory":
            return 1
        case "neighborhood":
            return 0.84
        case "street":
            return 0.7
    }
}

function getPinTone(band: string): string {
    switch (band) {
        case "green":
            return "map-pin-band-green"
        case "yellow":
            return "map-pin-band-yellow"
        case "red":
            return "map-pin-band-red"
        case "gray":
            return "map-pin-band-gray"
        default:
            return "map-pin-band-gray"
    }
}

function MapTab({
    apartments,
    onOpenDrawer,
    visible = true,
    activeApartmentId = null
}: MapTabProps) {
    const {
        apartments: mapApartments,
        sourceState,
        loading: mapLoading,
        refreshing,
        errorMessage,
        refreshMapData
    } = useMapData(visible)
    const mapHostRef = useRef<HTMLDivElement | null>(null)
    const mapRef = useRef<L.Map | null>(null)
    const moveTimerRef = useRef<number | null>(null)
    const poiPopoverRef = useRef<HTMLDivElement | null>(null)
    const overlayRootRef = useRef<HTMLDivElement | null>(null)
    const [mapReady, setMapReady] = useState(false)
    const [mapSize, setMapSize] = useState({ width: 0, height: 0 })
    const [viewportBounds, setViewportBounds] = useState<L.LatLngBounds | null>(
        null
    )
    const [detailMode, setDetailMode] = useState<MapDetailMode>("territory")
    const [poiToggles, setPoiToggles] = useState(DEFAULT_POI_TOGGLES)
    const [selectedPoi, setSelectedPoi] = useState<PoiSelection | null>(null)
    const map = mapRef.current

    const apartmentsWithCoords = useMemo(
        () =>
            mapApartments.filter(
                apartment =>
                    Number.isFinite(apartment.latitude) &&
                    Number.isFinite(apartment.longitude)
            ),
        [mapApartments]
    )
    const missingCoordinateCount = apartments.filter(
        apartment =>
            !Number.isFinite(apartment.latitude) ||
            !Number.isFinite(apartment.longitude)
    ).length
    const freshBandLabels = useMemo(
        () =>
            new Map<number, ReturnType<typeof getFreshnessBandFromApartment>>(
                apartmentsWithCoords.map(apartment => [
                    apartment.id,
                    getFreshnessBandFromApartment(apartment)
                ])
            ),
        [apartmentsWithCoords]
    )
    const viewportTargetBounds = useMemo(
        () =>
            computeViewportTarget(apartmentsWithCoords, activeApartmentId),
        [activeApartmentId, apartmentsWithCoords]
    )
    const sourceLabel = formatSourceState(sourceState)
    const sourceDetail =
        sourceState === "cache"
            ? "Map tiles and pins are reusing the cached browser snapshot."
            : sourceState === "api"
              ? "Map data is coming from the live backend snapshot."
              : "Map data is falling back to demo coordinates."
    const visiblePoiPoints = useMemo(() => {
        const points: Array<{
            apartment: MapDataApartment
            point: MapDataApartment["poiPoints"][number]
        }> = []

        for (const apartment of apartmentsWithCoords) {
            for (const point of apartment.poiPoints) {
                if (!poiToggles[point.type]) {
                    continue
                }
                if (viewportBounds != null) {
                    const candidate = L.latLng(point.latitude, point.longitude)
                    if (!viewportBounds.contains(candidate)) {
                        continue
                    }
                }
                points.push({ apartment, point })
            }
        }

        return points
    }, [apartmentsWithCoords, poiToggles, viewportBounds])

    const selectedPoiPoint = useMemo(() => {
        if (selectedPoi == null) {
            return null
        }

        return (
            visiblePoiPoints.find(
                ({ apartment, point }) =>
                    apartment.id === selectedPoi.apartmentId &&
                    point.id === selectedPoi.pointId
            ) ?? null
        )
    }, [selectedPoi, visiblePoiPoints])

    const selectedPoiPosition = useMemo(() => {
        if (map == null || !mapReady || selectedPoiPoint == null) {
            return null
        }

        return projectPoint(
            map,
            selectedPoiPoint.point.latitude,
            selectedPoiPoint.point.longitude
        )
    }, [map, mapReady, selectedPoiPoint])

    useEffect(() => {
        if (selectedPoi != null && selectedPoiPoint == null) {
            setSelectedPoi(null)
        }
    }, [selectedPoi, selectedPoiPoint])

    useEffect(() => {
        if (selectedPoi == null) {
            return
        }

        const handlePointerDown = (event: PointerEvent) => {
            const target = event.target
            if (!(target instanceof Node)) {
                return
            }
            if (poiPopoverRef.current?.contains(target)) {
                return
            }
            setSelectedPoi(null)
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setSelectedPoi(null)
            }
        }

        document.addEventListener("pointerdown", handlePointerDown, true)
        document.addEventListener("keydown", handleKeyDown)

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown, true)
            document.removeEventListener("keydown", handleKeyDown)
        }
    }, [selectedPoi])

    useEffect(() => {
        let cancelled = false

        if (!visible || mapRef.current != null || mapHostRef.current == null) {
            return () => {
                cancelled = true
            }
        }

        const map = L.map(mapHostRef.current, {
            zoomControl: true,
            preferCanvas: true
        })
        mapRef.current = map
        map.setView(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM)
        createCachedTileLayer(
            "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                attribution:
                    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                maxZoom: 19
            }
        ).addTo(map)
        const overlayRoot = document.createElement("div")
        overlayRoot.className = "map-overlay"
        map.getPanes().overlayPane.appendChild(overlayRoot)
        // Keep the custom overlay clickable without letting Leaflet treat it
        // like a map interaction surface.
        L.DomEvent.disableClickPropagation(overlayRoot)
        L.DomEvent.disableScrollPropagation(overlayRoot)
        overlayRootRef.current = overlayRoot

        const syncViewport = () => {
            if (moveTimerRef.current != null) {
                window.cancelAnimationFrame(moveTimerRef.current)
            }
            moveTimerRef.current = window.requestAnimationFrame(() => {
                if (cancelled || mapRef.current == null) {
                    return
                }
                setViewportBounds(map.getBounds())
                const size = map.getSize()
                setMapSize({ width: size.x, height: size.y })
            })
        }

        map.on("moveend", syncViewport)
        map.on("zoomend", syncViewport)
        map.on("resize", syncViewport)

        const size = map.getSize()
        setMapSize({ width: size.x, height: size.y })
        setViewportBounds(map.getBounds())
        setMapReady(true)

        return () => {
            cancelled = true
            if (moveTimerRef.current != null) {
                window.cancelAnimationFrame(moveTimerRef.current)
                moveTimerRef.current = null
            }
            map.off("moveend", syncViewport)
            map.off("zoomend", syncViewport)
            map.off("resize", syncViewport)
            if (overlayRootRef.current?.parentNode != null) {
                overlayRootRef.current.parentNode.removeChild(
                    overlayRootRef.current
                )
            }
            overlayRootRef.current = null
            map.remove()
            mapRef.current = null
            setMapReady(false)
        }
    }, [visible])

    useEffect(() => {
        const map = mapRef.current
        if (!visible || map == null || viewportTargetBounds == null) {
            return
        }

        let cancelled = false
        let firstFrame = 0
        let secondFrame = 0

        const syncViewport = () => {
            if (cancelled || mapRef.current == null) {
                return
            }

            // Wait for the hidden tab to fully reflow before asking Leaflet to fit.
            map.invalidateSize()
            map.fitBounds(viewportTargetBounds, { padding: [48, 48] })
            setViewportBounds(map.getBounds())
            const size = map.getSize()
            setMapSize({ width: size.x, height: size.y })
        }

        firstFrame = window.requestAnimationFrame(() => {
            secondFrame = window.requestAnimationFrame(syncViewport)
        })

        return () => {
            cancelled = true
            window.cancelAnimationFrame(firstFrame)
            window.cancelAnimationFrame(secondFrame)
        }
    }, [visible, viewportTargetBounds])

    useEffect(() => {
        if (!visible || mapRef.current == null) {
            return
        }

        const map = mapRef.current
        const size = map.getSize()
        setMapSize({ width: size.x, height: size.y })
    }, [visible])

    const routeOverlay = useMemo(() => {
        if (!map || !mapReady || detailMode === "territory") {
            return null
        }

        const paths = apartmentsWithCoords.flatMap(apartment => {
            const polyline = apartment.routePolyline
            if (!polyline || polyline.encoded.trim() === "") {
                return []
            }

            const decoded = decode(polyline.encoded, polyline.precision)
            if (decoded.length < 2) {
                return []
            }

            const projected = decoded.map(([lat, lng]) =>
                projectPoint(map, lat, lng)
            )
            return [
                {
                    id: apartment.id,
                    path: buildPath(projected),
                    freshnessBand: freshBandLabels.get(apartment.id) ?? "gray",
                    title: `${apartment.addressInput} route, ${apartment.commuteMinutes} min`
                }
            ]
        })

        return paths
    }, [apartmentsWithCoords, detailMode, freshBandLabels, mapReady, map])

    const territoryCircles = useMemo(() => {
        if (!map || !mapReady || detailMode !== "territory") {
            return []
        }

        return apartmentsWithCoords.map(apartment => {
            const radiusMeters = apartment.commuteMinutes * 0.15 * 1609.34
            const center = projectPoint(
                map,
                apartment.latitude,
                apartment.longitude
            )
            const radiusPixels = getRadiusPixels(
                map,
                apartment.latitude,
                apartment.longitude,
                radiusMeters
            )

            return {
                id: apartment.id,
                center,
                radiusPixels,
                freshnessBand: freshBandLabels.get(apartment.id) ?? "gray",
                title: `${apartment.addressInput} territory, ${apartment.commuteMinutes} min commute`
            }
        })
    }, [apartmentsWithCoords, detailMode, freshBandLabels, mapReady, map])

    const pinPositions = useMemo(() => {
        if (!map || !mapReady) {
            return []
        }

        return apartmentsWithCoords.map(apartment => {
            const point = projectPoint(
                map,
                apartment.latitude,
                apartment.longitude
            )
            return {
                apartment,
                point,
                freshnessBand: freshBandLabels.get(apartment.id) ?? "gray"
            }
        })
    }, [apartmentsWithCoords, freshBandLabels, mapReady, map])

    const missingCountLabel = `${missingCoordinateCount} apartment${missingCoordinateCount === 1 ? "" : "s"} not shown`

    function togglePoi(category: MapPoiCategory) {
        setPoiToggles(current => ({
            ...current,
            [category]: !current[category]
        }))
    }

    function handleRefresh() {
        void refreshMapData()
    }

    function toggleSelectedPoi(apartmentId: number, pointId: number) {
        setSelectedPoi(current => {
            if (
                current != null &&
                current.apartmentId === apartmentId &&
                current.pointId === pointId
            ) {
                return null
            }
            return { apartmentId, pointId }
        })
    }

    return (
        <section className="map-panel" aria-label="Interactive map view">
            <section className="top-strip map-summary-strip">
                <div className="top-strip-card">
                    <span className="card-label">Map source</span>
                    <strong>{sourceLabel}</strong>
                    <span>{sourceDetail}</span>
                    <span>
                        {mapLoading
                            ? "Loading map snapshot…"
                            : `${apartmentsWithCoords.length} apartments with coordinates`}
                    </span>
                </div>

                <div className="top-strip-card">
                    <span className="card-label">Detail mode</span>
                    <strong>
                        {detailMode === "territory"
                            ? "Territory"
                            : detailMode === "neighborhood"
                              ? "Neighborhood"
                              : "Street"}
                    </strong>
                    <span>Routes and POIs follow the selected level.</span>
                    <span>{missingCountLabel}</span>
                </div>

                <div className="top-strip-card">
                    <span className="card-label">Refresh</span>
                    <strong>Explicit map reload</strong>
                    <span>
                        Requests `map_data` and replaces the cached snapshot.
                    </span>
                    <button
                        className="secondary-button"
                        type="button"
                        disabled={refreshing || mapLoading}
                        onClick={handleRefresh}
                    >
                        {refreshing ? "Refreshing…" : "Refresh map data"}
                    </button>
                </div>
            </section>

            {errorMessage ? (
                <div className="flash-banner flash-banner-error" role="status">
                    <span>{errorMessage}</span>
                </div>
            ) : null}

            <div className="map-toolbar">
                <fieldset className="map-control-group">
                    <legend>Detail mode</legend>
                    <div
                        className="map-button-row"
                        role="radiogroup"
                        aria-label="Detail mode"
                    >
                        {(
                            [
                                ["territory", "Territory"],
                                ["neighborhood", "Neighborhood"],
                                ["street", "Street"]
                            ] as const
                        ).map(([value, label]) => (
                            <label
                                key={value}
                                className={`map-pill-button${detailMode === value ? " active" : ""}`}
                            >
                                <input
                                    type="radio"
                                    name="map-detail-mode"
                                    checked={detailMode === value}
                                    onChange={() => setDetailMode(value)}
                                />
                                <span>{label}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <fieldset className="map-control-group map-poi-group">
                    <legend>POI layers</legend>
                    <div className="map-poi-controls">
                        {POI_CATEGORIES.map(({ category, label, color }) => (
                            <label key={category} className="map-poi-toggle">
                                <input
                                    type="checkbox"
                                    checked={poiToggles[category]}
                                    onChange={() => togglePoi(category)}
                                />
                                <span
                                    className="map-poi-toggle-swatch"
                                    style={{ background: color }}
                                />
                                <span>{label}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>
            </div>

            <div className="map-stage">
                <section
                    className="map-canvas"
                    ref={mapHostRef}
                    aria-label="Leaflet map canvas"
                />

                {mapReady && mapRef.current != null && overlayRootRef.current != null
                    ? createPortal(
                          <>
                              {territoryCircles.map(circle => (
                                <svg
                                    key={circle.id}
                                    className={`map-territory-circle ${circle.freshnessBand}`}
                                    width={mapSize.width}
                                    height={mapSize.height}
                                viewBox={`0 0 ${mapSize.width} ${mapSize.height}`}
                            >
                                <title>{circle.title}</title>
                                <circle
                                    cx={circle.center.x}
                                    cy={circle.center.y}
                                    r={circle.radiusPixels}
                                    className={`map-territory-ring ${circle.freshnessBand}`}
                                />
                                    </svg>
                              ))}

                              {routeOverlay != null ? (
                                  <svg
                                      className="map-route-overlay"
                                      width={mapSize.width}
                                      height={mapSize.height}
                                      viewBox={`0 0 ${mapSize.width} ${mapSize.height}`}
                                  >
                                      <title>Commute route overlay</title>
                                      {routeOverlay.map(route => (
                                          <path
                                              key={route.id}
                                              d={route.path}
                                              className={`map-route-path ${detailMode === "neighborhood" ? "map-route-dashed" : "map-route-solid"} ${route.freshnessBand}`}
                                          >
                                              <title>{route.title}</title>
                                          </path>
                                      ))}
                                  </svg>
                              ) : null}

                              {map == null
                                  ? null
                                  : visiblePoiPoints.map(({ apartment, point }) => {
                                        const projected = projectPoint(
                                            map,
                                            point.latitude,
                                            point.longitude
                                        )
                                        const categoryColor = getPoiColor(
                                            point.type
                                        )
                                        const walkMinutes =
                                            formatPoiWalkMinutes(
                                                point.distanceM
                                            )
                                        const isSelected =
                                            selectedPoi?.apartmentId ===
                                                apartment.id &&
                                            selectedPoi?.pointId === point.id

                                        return (
                                            <button
                                                key={`${apartment.id}:${point.id}`}
                                                type="button"
                                                className={`map-poi-dot poi-${point.type}${isSelected ? " active" : ""}`}
                                                style={{
                                                    left: `${projected.x}px`,
                                                    top: `${projected.y}px`,
                                                    background: categoryColor
                                                }}
                                                aria-label={`${point.name} POI, about ${walkMinutes} minute walk`}
                                                aria-pressed={isSelected}
                                                title={`${point.name} · ${walkMinutes} min`}
                                                onClick={() =>
                                                    toggleSelectedPoi(
                                                        apartment.id,
                                                        point.id
                                                    )
                                                }
                                                onPointerDown={event =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <span className="sr-only">
                                                    {point.name}
                                                </span>
                                            </button>
                                        )
                                    })}

                              {selectedPoiPoint != null &&
                              selectedPoiPosition != null ? (
                                  <div
                                      ref={poiPopoverRef}
                                      className="map-poi-popover"
                                      style={{
                                          left: `${selectedPoiPosition.x}px`,
                                          top: `${selectedPoiPosition.y}px`
                                      }}
                                  >
                                      <div className="map-poi-popover-header">
                                          <span
                                              className="map-poi-popover-swatch"
                                              style={{
                                                  background: getPoiColor(
                                                      selectedPoiPoint.point
                                                          .type
                                                  )
                                              }}
                                          />
                                          <div>
                                              <span className="card-label">
                                                  {formatPoiLabel(
                                                      selectedPoiPoint.point
                                                          .type
                                                  )}
                                              </span>
                                              <strong>
                                                  {selectedPoiPoint.point.name}
                                              </strong>
                                          </div>
                                          <button
                                              className="map-poi-popover-close"
                                              type="button"
                                              aria-label="Close POI popover"
                                              onClick={() =>
                                                  setSelectedPoi(null)
                                              }
                                          >
                                              ×
                                          </button>
                                      </div>

                                      <div className="map-poi-popover-meta">
                                          <span className="map-poi-popover-distance">
                                              {formatPoiWalkMinutes(
                                                  selectedPoiPoint.point
                                                      .distanceM
                                              )}{" "}
                                              min walk
                                          </span>
                                          <span>
                                              {selectedPoiPoint.apartment.addressInput}
                                          </span>
                                      </div>

                                      <div className="map-poi-popover-actions">
                                          <button
                                              className="secondary-button"
                                              type="button"
                                              onClick={() => {
                                                  onOpenDrawer(
                                                      "edit",
                                                      selectedPoiPoint.apartment.id
                                                  )
                                                  setSelectedPoi(null)
                                              }}
                                          >
                                              Open apartment
                                          </button>
                                          <button
                                              className="secondary-button"
                                              type="button"
                                              onClick={() => setSelectedPoi(null)}
                                          >
                                              Close
                                          </button>
                                      </div>
                                  </div>
                              ) : null}

                              {pinPositions.map(
                                  ({ apartment, point, freshnessBand }) => {
                                      const isActive =
                                          activeApartmentId === apartment.id
                                      const pinScale = getPinScale(detailMode)
                                      const score = formatScore(
                                          apartment.finalDecisionScore
                                      )
                                      const title =
                                          detailMode === "street"
                                              ? apartment.addressInput
                                              : `${apartment.addressInput} · score ${score}`
                                      return (
                                          <button
                                              key={apartment.id}
                                              type="button"
                                              className={`map-pin ${getPinTone(freshnessBand)} map-pin-${detailMode}${isActive ? " active" : ""}`}
                                              data-selected={
                                                  isActive ? "true" : "false"
                                              }
                                              style={{
                                                  left: `${point.x}px`,
                                                  top: `${point.y}px`,
                                                  transform: `translate(-50%, -100%) scale(${pinScale})`
                                              }}
                                              aria-label={`${apartment.addressInput} pin`}
                                              title={title}
                                              onClick={() =>
                                                  onOpenDrawer(
                                                      "edit",
                                                      apartment.id
                                                  )
                                              }
                                          >
                                              <span className="map-pin-address">
                                                  {detailMode === "street"
                                                      ? apartment.addressInput.split(
                                                            ","
                                                        )[0]
                                                      : apartment.addressInput}
                                              </span>
                                              {detailMode !== "street" ? (
                                                  <span className="map-pin-score">
                                                      {score}
                                                  </span>
                                              ) : null}
                                          </button>
                                      )
                                  }
                              )}
                          </>,
                          overlayRootRef.current
                      )
                    : null}

                {missingCoordinateCount > 0 ? (
                    <div className="map-missing-badge" role="status">
                        {missingCountLabel}
                    </div>
                ) : null}

                {!mapReady && !mapLoading ? (
                    <div className="map-empty-state">
                        <strong>Preparing map canvas</strong>
                        <span>Loading tile cache and pin overlays.</span>
                    </div>
                ) : null}
            </div>
        </section>
    )
}

export default MapTab
