import { decode } from "@googlemaps/polyline-codec"
import L from "leaflet"
import { useEffect, useMemo, useRef, useState } from "react"
import type { DataSource } from "../api"
import { useMapData } from "../hooks/useMapData"
import { createCachedTileLayer } from "../map/createCachedTileLayer"
import { getFreshnessBandFromApartment } from "../map/freshness"
import {
    invalidateDivergentMapDataSnapshot,
    invalidateMapDataSnapshot
} from "../map/map-data-cache"
import {
    buildShellPreviewMapData,
    hasRenderableApartmentCoordinates,
    normalizeApartmentIds,
    reconcileMapDataApartments
} from "../map/map-shell-contract"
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

type EffectiveMapState = "preview" | "cache" | "api" | "empty"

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

function formatSourceState(sourceState: EffectiveMapState): string {
    switch (sourceState) {
        case "api":
            return "Backend-connected"
        case "cache":
            return "Cached browser snapshot"
        case "preview":
            return "Local preview"
        case "empty":
            return "Backend-connected"
        default:
            return "Unknown"
    }
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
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

function getPoiColor(category: MapPoiCategory): string {
    return (
        POI_CATEGORIES.find(entry => entry.category === category)?.color ??
        "#6b7280"
    )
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

function getPinIconSize(mode: MapDetailMode): L.PointExpression {
    switch (mode) {
        case "territory":
            return [208, 84]
        case "neighborhood":
            return [184, 76]
        case "street":
            return [156, 68]
    }
}

function getPinIconAnchor(mode: MapDetailMode): L.PointExpression {
    switch (mode) {
        case "territory":
            return [104, 84]
        case "neighborhood":
            return [92, 76]
        case "street":
            return [78, 68]
    }
}

function createMarkerKeyboardHandler(onActivate: () => void) {
    return (event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") {
            return
        }
        event.preventDefault()
        onActivate()
    }
}

function decorateMarkerElement(
    element: HTMLElement | null,
    label: string,
    onActivate: () => void
): () => void {
    if (element == null) {
        return () => {}
    }

    const handleKeyDown = createMarkerKeyboardHandler(onActivate)
    element.setAttribute("role", "button")
    element.setAttribute("aria-label", label)
    element.tabIndex = 0
    element.addEventListener("keydown", handleKeyDown)

    return () => {
        element.removeEventListener("keydown", handleKeyDown)
    }
}

function createPoiPopupContent(
    apartment: MapDataApartment,
    point: MapDataApartment["poiPoints"][number],
    onOpenDrawer: (mode: DrawerMode, apartmentId?: number) => void,
    onClose: () => void
): HTMLElement {
    const root = document.createElement("div")
    root.className = "map-poi-popover"

    const header = document.createElement("div")
    header.className = "map-poi-popover-header"

    const swatch = document.createElement("span")
    swatch.className = "map-poi-popover-swatch"
    swatch.style.background = getPoiColor(point.type)
    header.appendChild(swatch)

    const headerText = document.createElement("div")
    const label = document.createElement("span")
    label.className = "card-label"
    label.textContent = formatPoiLabel(point.type)
    const title = document.createElement("strong")
    title.textContent = point.name
    headerText.append(label, title)
    header.appendChild(headerText)

    const closeButton = document.createElement("button")
    closeButton.className = "map-poi-popover-close"
    closeButton.type = "button"
    closeButton.setAttribute("aria-label", "Close POI popover")
    closeButton.textContent = "×"
    closeButton.addEventListener("click", () => onClose())
    header.appendChild(closeButton)

    const meta = document.createElement("div")
    meta.className = "map-poi-popover-meta"
    const distance = document.createElement("span")
    distance.className = "map-poi-popover-distance"
    distance.textContent = `${formatPoiWalkMinutes(point.distanceM)} min walk`
    const apartmentLabel = document.createElement("span")
    apartmentLabel.textContent = apartment.addressInput
    meta.append(distance, apartmentLabel)

    const actions = document.createElement("div")
    actions.className = "map-poi-popover-actions"

    const openButton = document.createElement("button")
    openButton.className = "secondary-button"
    openButton.type = "button"
    openButton.textContent = "Open apartment"
    openButton.addEventListener("click", () => {
        onOpenDrawer("edit", apartment.id)
        onClose()
    })

    const dismissButton = document.createElement("button")
    dismissButton.className = "secondary-button"
    dismissButton.type = "button"
    dismissButton.textContent = "Close"
    dismissButton.addEventListener("click", () => onClose())

    actions.append(openButton, dismissButton)
    root.append(header, meta, actions)

    return root
}

function MapTab({
    apartments,
    dataSource,
    loading,
    onOpenDrawer,
    onCloseDrawer: _onCloseDrawer,
    visible = true,
    activeApartmentId = null
}: MapTabProps) {
    const {
        apartments: rawMapApartments,
        sourceState,
        loading: mapLoading,
        refreshing,
        errorMessage,
        refreshMapData
    } = useMapData(visible)
    const mapHostRef = useRef<HTMLDivElement | null>(null)
    const mapRef = useRef<L.Map | null>(null)
    const layerCleanupRef = useRef<(() => void) | null>(null)
    const [mapReady, setMapReady] = useState(false)
    const [detailMode, setDetailMode] = useState<MapDetailMode>("territory")
    const [poiToggles, setPoiToggles] = useState(DEFAULT_POI_TOGGLES)

    const shellApartmentIds = useMemo(
        () => normalizeApartmentIds(apartments.map(apartment => apartment.id)),
        [apartments]
    )
    const shellPreviewApartments = useMemo(
        () => buildShellPreviewMapData(apartments),
        [apartments]
    )
    const reconciledMapData = useMemo(
        () => reconcileMapDataApartments(rawMapApartments, shellApartmentIds),
        [rawMapApartments, shellApartmentIds]
    )
    const hasContractFailure =
        reconciledMapData.unexpectedApartmentIds.length > 0 ||
        reconciledMapData.mismatchedPoiApartmentIds.length > 0

    const effectiveState: EffectiveMapState =
        dataSource !== "api"
            ? "preview"
            : sourceState === "demo" || hasContractFailure
              ? "empty"
              : reconciledMapData.apartments.length > 0
                ? sourceState === "cache"
                    ? "cache"
                    : "api"
                : "empty"

    const effectiveApartments = useMemo(() => {
        if (effectiveState === "preview") {
            return shellPreviewApartments
        }
        if (effectiveState === "cache" || effectiveState === "api") {
            return reconciledMapData.apartments.filter(
                hasRenderableApartmentCoordinates
            )
        }
        return []
    }, [effectiveState, reconciledMapData.apartments, shellPreviewApartments])

    const missingCoordinateCount = apartments.filter(
        apartment => !hasRenderableApartmentCoordinates(apartment)
    ).length
    const freshBandLabels = useMemo(
        () =>
            new Map<number, ReturnType<typeof getFreshnessBandFromApartment>>(
                effectiveApartments.map(apartment => [
                    apartment.id,
                    getFreshnessBandFromApartment(apartment)
                ])
            ),
        [effectiveApartments]
    )
    const viewportTargetBounds = useMemo(
        () => computeViewportTarget(effectiveApartments, activeApartmentId),
        [activeApartmentId, effectiveApartments]
    )

    const sourceLabel = formatSourceState(effectiveState)
    const sourceDetail =
        effectiveState === "preview"
            ? "Showing a local shell preview without backend routes or POIs."
            : effectiveState === "cache"
              ? "Rendering the last reconciled backend map snapshot cached in this browser."
              : effectiveState === "api"
                ? "Rendering the live backend map snapshot for the current apartments."
                : "No reconciled backend map snapshot is available for this apartment set yet."

    const refreshDescription =
        dataSource !== "api"
            ? "Unavailable while the workspace is using a local shell preview."
            : hasContractFailure
              ? "Refresh is paused until the divergent map cache is cleared."
              : sourceState === "demo" || rawMapApartments.length === 0
                ? "Waiting for a shell-scoped backend map snapshot."
                : "Requests map data and replaces the cached snapshot."

    const effectiveErrorMessage =
        hasContractFailure && dataSource === "api"
            ? "Cached map data no longer matches the current apartment set. The stale snapshot was dropped."
            : dataSource === "api" && sourceState !== "demo"
              ? errorMessage
              : null

    useEffect(() => {
        if (!visible || dataSource !== "api") {
            return
        }

        if (sourceState === "demo" || hasContractFailure) {
            void invalidateMapDataSnapshot()
            return
        }

        void invalidateDivergentMapDataSnapshot(shellApartmentIds)
    }, [
        dataSource,
        hasContractFailure,
        shellApartmentIds,
        sourceState,
        visible
    ])

    useEffect(() => {
        if (!visible || mapRef.current != null || mapHostRef.current == null) {
            return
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
        map.invalidateSize()
        setMapReady(true)

        return () => {
            layerCleanupRef.current?.()
            layerCleanupRef.current = null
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

            map.invalidateSize()
            map.fitBounds(viewportTargetBounds, { padding: [48, 48] })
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
        const map = mapRef.current
        if (!visible || map == null || !mapReady) {
            layerCleanupRef.current?.()
            layerCleanupRef.current = null
            return
        }

        layerCleanupRef.current?.()

        const layerRemovers: Array<() => void> = []
        const cleanupCallbacks: Array<() => void> = []

        const addLayer = <T extends { addTo(map: L.Map): T; remove(): T }>(
            layer: T
        ): T => {
            layer.addTo(map)
            layerRemovers.push(() => {
                layer.remove()
            })
            return layer
        }

        if (detailMode === "territory") {
            for (const apartment of effectiveApartments) {
                addLayer(
                    L.circle([apartment.latitude, apartment.longitude], {
                        radius: apartment.commuteMinutes * 0.15 * 1609.34,
                        className: `map-territory-ring ${freshBandLabels.get(apartment.id) ?? "gray"}`,
                        interactive: false
                    })
                )
            }
        }

        if (detailMode !== "territory") {
            for (const apartment of effectiveApartments) {
                const polyline = apartment.routePolyline
                if (polyline == null || polyline.encoded.trim() === "") {
                    continue
                }

                const decoded = decode(polyline.encoded, polyline.precision)
                if (decoded.length < 2) {
                    continue
                }

                addLayer(
                    L.polyline(decoded as L.LatLngExpression[], {
                        className: `map-route-path ${detailMode === "neighborhood" ? "map-route-dashed" : "map-route-solid"} ${freshBandLabels.get(apartment.id) ?? "gray"}`,
                        interactive: false
                    })
                )
            }
        }

        for (const apartment of effectiveApartments) {
            const isActive = activeApartmentId === apartment.id
            const score = formatScore(apartment.finalDecisionScore)
            const pinClassName = `map-pin ${getPinTone(freshBandLabels.get(apartment.id) ?? "gray")} map-pin-${detailMode}${isActive ? " active" : ""}`
            const icon = L.divIcon({
                className: pinClassName,
                html:
                    `<span class="map-pin-address">${escapeHtml(
                        detailMode === "street"
                            ? (apartment.addressInput.split(",")[0] ??
                                  apartment.addressInput)
                            : apartment.addressInput
                    )}</span>` +
                    (detailMode !== "street"
                        ? `<span class="map-pin-score">${escapeHtml(score)}</span>`
                        : ""),
                iconSize: getPinIconSize(detailMode),
                iconAnchor: getPinIconAnchor(detailMode)
            })

            const marker = addLayer(
                L.marker([apartment.latitude, apartment.longitude], {
                    icon,
                    title:
                        detailMode === "street"
                            ? apartment.addressInput
                            : `${apartment.addressInput} · score ${score}`
                })
            )
            const openDrawer = () => onOpenDrawer("edit", apartment.id)
            marker.on("click", openDrawer)
            cleanupCallbacks.push(
                decorateMarkerElement(
                    marker.getElement?.() ?? null,
                    `${apartment.addressInput} pin`,
                    openDrawer
                )
            )
        }

        for (const apartment of effectiveApartments) {
            for (const point of apartment.poiPoints) {
                if (!poiToggles[point.type]) {
                    continue
                }

                const marker = addLayer(
                    L.marker([point.latitude, point.longitude], {
                        icon: L.divIcon({
                            className: `map-poi-dot poi-${point.type}`,
                            html: "",
                            iconSize: [16, 16],
                            iconAnchor: [8, 8]
                        }),
                        title: `${point.name} · ${formatPoiWalkMinutes(point.distanceM)} min`
                    })
                )
                const closePopup = () => {
                    marker.closePopup()
                }
                marker.bindPopup(
                    createPoiPopupContent(
                        apartment,
                        point,
                        onOpenDrawer,
                        closePopup
                    ),
                    {
                        closeButton: false,
                        offset: [0, -12]
                    }
                )
                marker.on("click", () => {
                    marker.openPopup()
                })
                marker.on("popupopen", () => {
                    const element = marker.getElement?.() ?? null
                    element?.classList.add("active")
                })
                marker.on("popupclose", () => {
                    const element = marker.getElement?.() ?? null
                    element?.classList.remove("active")
                })
                cleanupCallbacks.push(
                    decorateMarkerElement(
                        marker.getElement?.() ?? null,
                        `${point.name} POI, about ${formatPoiWalkMinutes(
                            point.distanceM
                        )} minute walk`,
                        () => {
                            marker.openPopup()
                        }
                    )
                )
            }
        }

        layerCleanupRef.current = () => {
            for (const cleanup of cleanupCallbacks) {
                cleanup()
            }
            for (const remove of layerRemovers.reverse()) {
                remove()
            }
        }

        return () => {
            layerCleanupRef.current?.()
            layerCleanupRef.current = null
        }
    }, [
        activeApartmentId,
        detailMode,
        effectiveApartments,
        freshBandLabels,
        mapReady,
        onOpenDrawer,
        poiToggles,
        visible
    ])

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

    return (
        <section className="map-panel" aria-label="Interactive map view">
            <section className="top-strip map-summary-strip">
                <div className="top-strip-card">
                    <span className="card-label">Map source</span>
                    <strong>{sourceLabel}</strong>
                    <span>{sourceDetail}</span>
                    <span>
                        {loading || mapLoading
                            ? "Loading map snapshot…"
                            : `${effectiveApartments.length} apartments with coordinates`}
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
                    <span>{refreshDescription}</span>
                    <button
                        className="secondary-button"
                        type="button"
                        disabled={
                            refreshing ||
                            mapLoading ||
                            dataSource !== "api" ||
                            sourceState === "demo" ||
                            hasContractFailure ||
                            rawMapApartments.length === 0
                        }
                        onClick={handleRefresh}
                    >
                        {refreshing ? "Refreshing…" : "Refresh map data"}
                    </button>
                </div>
            </section>

            {effectiveErrorMessage ? (
                <div className="flash-banner flash-banner-error" role="status">
                    <span>{effectiveErrorMessage}</span>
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

                {missingCoordinateCount > 0 ? (
                    <div className="map-missing-badge" role="status">
                        {missingCountLabel}
                    </div>
                ) : null}

                {!mapReady && !mapLoading ? (
                    <div className="map-empty-state">
                        <strong>Preparing map canvas</strong>
                        <span>Loading Leaflet layers and cached tiles.</span>
                    </div>
                ) : null}

                {mapReady &&
                effectiveState === "empty" &&
                !loading &&
                !mapLoading ? (
                    <div className="map-empty-state">
                        <strong>Map context not ready</strong>
                        <span>
                            The current apartments need coordinates or a
                            reconciled backend map snapshot before this pane can
                            show routes and nearby places.
                        </span>
                    </div>
                ) : null}
            </div>
        </section>
    )
}

export default MapTab
