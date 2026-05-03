import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { demoApartments } from "../data"
import type { Apartment, MapDataApartment } from "../types"
import MapTab from "./MapTab"

const useMapDataState = vi.hoisted(() => ({
    apartments: [] as MapDataApartment[],
    sourceState: "demo" as "api" | "cache" | "demo",
    loading: false,
    refreshing: false,
    errorMessage: null as string | null,
    refreshMapData: vi.fn(async () => undefined)
}))

const mapDataCacheMock = vi.hoisted(() => ({
    invalidateMapDataSnapshot: vi.fn(async () => undefined),
    invalidateDivergentMapDataSnapshot: vi.fn(async () => false)
}))

const tileLayerMock = vi.hoisted(() => ({
    addTo: vi.fn()
}))

const leafletMock = vi.hoisted(() => {
    type Handler = (...args: unknown[]) => void

    function createHandlers() {
        return new Map<string, Set<Handler>>()
    }

    function emit(handlers: Map<string, Set<Handler>>, event: string) {
        for (const handler of handlers.get(event) ?? []) {
            handler()
        }
    }

    function createMap(host?: HTMLElement) {
        const handlers = createHandlers()
        const container = host ?? document.createElement("div")

        return {
            addLayer: vi.fn(),
            fitBounds: vi.fn(),
            getContainer: vi.fn(() => container),
            invalidateSize: vi.fn(),
            off: vi.fn((event: string, handler: Handler) => {
                handlers.get(event)?.delete(handler)
            }),
            on: vi.fn((event: string, handler: Handler) => {
                const listeners = handlers.get(event) ?? new Set<Handler>()
                listeners.add(handler)
                handlers.set(event, listeners)
            }),
            remove: vi.fn(() => {
                container.replaceChildren()
                handlers.clear()
            }),
            setView: vi.fn()
        }
    }

    function createIcon(options: { className?: string; html?: string }) {
        return {
            className: options.className ?? "",
            html: options.html ?? ""
        }
    }

    function createLayerFactory(kind: string) {
        return vi.fn(
            (
                _coords: unknown,
                options: {
                    icon?: {
                        className?: string
                        html?: string
                    }
                } = {}
            ) => {
                let element: HTMLElement | null = null
                let popupContent: HTMLElement | null = null
                let popupElement: HTMLElement | null = null
                const handlers = createHandlers()

                const layer = {
                    addTo: vi.fn((map: ReturnType<typeof createMap>) => {
                        if (kind !== "marker") {
                            return layer
                        }

                        element = document.createElement("div")
                        element.className = String(
                            options.icon?.className ?? ""
                        )
                        element.innerHTML = String(options.icon?.html ?? "")
                        element.addEventListener("click", () =>
                            emit(handlers, "click")
                        )
                        map.getContainer().appendChild(element)
                        return layer
                    }),
                    bindPopup: vi.fn((content: HTMLElement) => {
                        popupContent = content
                        return layer
                    }),
                    closePopup: vi.fn(() => {
                        popupElement?.remove()
                        popupElement = null
                        emit(handlers, "popupclose")
                        return layer
                    }),
                    getElement: vi.fn(() => element),
                    on: vi.fn((event: string, handler: Handler) => {
                        const listeners =
                            handlers.get(event) ?? new Set<Handler>()
                        listeners.add(handler)
                        handlers.set(event, listeners)
                        return layer
                    }),
                    openPopup: vi.fn(() => {
                        if (popupContent != null) {
                            popupElement = popupContent
                            document.body.appendChild(popupElement)
                        }
                        emit(handlers, "popupopen")
                        return layer
                    }),
                    remove: vi.fn(() => {
                        popupElement?.remove()
                        popupElement = null
                        element?.remove()
                        element = null
                        return layer
                    })
                }

                return layer
            }
        )
    }

    return {
        circle: createLayerFactory("circle"),
        divIcon: vi.fn(createIcon),
        map: vi.fn((host?: HTMLElement) => createMap(host)),
        marker: createLayerFactory("marker"),
        polyline: createLayerFactory("polyline")
    }
})

vi.mock("../hooks/useMapData", () => ({
    useMapData: vi.fn(() => useMapDataState)
}))

vi.mock("../map/map-data-cache", () => ({
    invalidateMapDataSnapshot: mapDataCacheMock.invalidateMapDataSnapshot,
    invalidateDivergentMapDataSnapshot:
        mapDataCacheMock.invalidateDivergentMapDataSnapshot
}))

vi.mock("../map/createCachedTileLayer", () => ({
    createCachedTileLayer: vi.fn(() => tileLayerMock)
}))

vi.mock("leaflet", () => ({
    default: leafletMock,
    ...leafletMock
}))

const boardApartments: Apartment[] = [
    demoApartments[0],
    { ...demoApartments[1], latitude: null, longitude: null }
]

const alignedMapData: MapDataApartment[] = [
    {
        id: 101,
        addressInput: demoApartments[0].addressInput,
        latitude: demoApartments[0].latitude ?? 0,
        longitude: demoApartments[0].longitude ?? 0,
        finalDecisionScore: demoApartments[0].finalDecisionScore ?? 42,
        commuteMinutes: demoApartments[0].computed.commuteMinutes,
        POIDisplayRefreshedAt: demoApartments[0].poiDisplayRefreshedAt,
        CommuteRefreshedAt: demoApartments[0].commuteRefreshedAt,
        GeocodedAt: demoApartments[0].geocodedAt,
        poiPoints: [
            {
                id: 1,
                apartmentId: 101,
                name: "Key Food",
                type: "grocery",
                latitude: 40.6855,
                longitude: -73.974,
                distanceM: 240,
                osmID: 11
            },
            {
                id: 2,
                apartmentId: 101,
                name: "Grand St Subway",
                type: "subway",
                latitude: 40.6858,
                longitude: -73.9735,
                distanceM: 300,
                osmID: 12
            }
        ],
        routePolyline: {
            encoded: "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
            precision: 5,
            duration: 39,
            distance: 1200,
            stepsCount: 3
        }
    }
]

beforeEach(() => {
    useMapDataState.apartments = []
    useMapDataState.sourceState = "demo"
    useMapDataState.loading = false
    useMapDataState.refreshing = false
    useMapDataState.errorMessage = null
    useMapDataState.refreshMapData.mockClear()
    mapDataCacheMock.invalidateMapDataSnapshot.mockClear()
    mapDataCacheMock.invalidateDivergentMapDataSnapshot.mockClear()
    tileLayerMock.addTo.mockClear()
    leafletMock.map.mockClear()
    leafletMock.marker.mockClear()
    leafletMock.circle.mockClear()
    leafletMock.polyline.mockClear()
    leafletMock.divIcon.mockClear()
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
        callback(0)
        return 1
    })
    vi.stubGlobal("cancelAnimationFrame", vi.fn())
})

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
})

describe("MapTab", () => {
    it("renders a local preview from the shell apartments and disables refresh", async () => {
        useMapDataState.apartments = alignedMapData
        useMapDataState.sourceState = "cache"

        const onOpenDrawer = vi.fn()
        render(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
                loading={false}
                onOpenDrawer={onOpenDrawer}
                onCloseDrawer={vi.fn()}
                visible
                activeApartmentId={101}
            />
        )

        await waitFor(() =>
            expect(
                screen.getByText("Local preview", { selector: "strong" })
            ).toBeInTheDocument()
        )
        expect(
            screen.getByRole("button", {
                name: /145 bergen st, brooklyn, ny pin/i
            })
        ).toBeInTheDocument()
        expect(
            screen.getByRole("button", { name: /refresh map data/i })
        ).toBeDisabled()
        expect(
            screen.queryByRole("button", { name: /key food poi/i })
        ).toBeNull()
        expect(document.querySelector(".map-overlay")).toBeNull()
        expect(leafletMock.marker).toHaveBeenCalled()
        expect(leafletMock.circle).toHaveBeenCalled()

        fireEvent.click(
            screen.getByRole("button", {
                name: /145 bergen st, brooklyn, ny pin/i
            })
        )
        expect(onOpenDrawer).toHaveBeenCalledWith("edit", 101)
    })

    it("renders Leaflet-owned POI and route layers for api-backed map data", async () => {
        useMapDataState.apartments = alignedMapData
        useMapDataState.sourceState = "cache"

        const onOpenDrawer = vi.fn()
        render(
            <MapTab
                apartments={boardApartments}
                dataSource="api"
                loading={false}
                onOpenDrawer={onOpenDrawer}
                onCloseDrawer={vi.fn()}
                visible
                activeApartmentId={101}
            />
        )

        await waitFor(() =>
            expect(
                screen.getByText("Cached browser snapshot", {
                    selector: "strong"
                })
            ).toBeInTheDocument()
        )

        expect(leafletMock.circle).toHaveBeenCalled()

        fireEvent.click(screen.getByRole("radio", { name: /neighborhood/i }))

        await waitFor(() => expect(leafletMock.polyline).toHaveBeenCalled())

        fireEvent.click(screen.getByRole("button", { name: /key food poi/i }))

        await waitFor(() =>
            expect(screen.getByText("Key Food")).toBeInTheDocument()
        )
        expect(screen.getByText(/3 min walk/i)).toBeInTheDocument()

        fireEvent.click(screen.getByRole("button", { name: /open apartment/i }))
        expect(onOpenDrawer).toHaveBeenCalledWith("edit", 101)
    })

    it("re-centers the map when the tab becomes visible", async () => {
        useMapDataState.apartments = alignedMapData
        useMapDataState.sourceState = "api"

        const view = render(
            <MapTab
                apartments={boardApartments}
                dataSource="api"
                loading={false}
                onOpenDrawer={vi.fn()}
                onCloseDrawer={vi.fn()}
                visible={false}
                activeApartmentId={101}
            />
        )

        view.rerender(
            <MapTab
                apartments={boardApartments}
                dataSource="api"
                loading={false}
                onOpenDrawer={vi.fn()}
                onCloseDrawer={vi.fn()}
                visible
                activeApartmentId={101}
            />
        )

        await waitFor(() => expect(leafletMock.map).toHaveBeenCalled())
        const mapInstance = leafletMock.map.mock.results[0]?.value as {
            fitBounds: ReturnType<typeof vi.fn>
        }

        await waitFor(() =>
            expect(mapInstance.fitBounds).toHaveBeenCalledWith(
                [
                    [
                        alignedMapData[0].latitude - 0.01,
                        alignedMapData[0].longitude - 0.01
                    ],
                    [
                        alignedMapData[0].latitude + 0.01,
                        alignedMapData[0].longitude + 0.01
                    ]
                ],
                { padding: [48, 48] }
            )
        )
    })

    it("invalidates divergent api-backed map data and shows the explicit empty state", async () => {
        useMapDataState.apartments = [
            {
                ...alignedMapData[0],
                id: 999,
                poiPoints: []
            }
        ]
        useMapDataState.sourceState = "cache"

        render(
            <MapTab
                apartments={boardApartments}
                dataSource="api"
                loading={false}
                onOpenDrawer={vi.fn()}
                onCloseDrawer={vi.fn()}
                visible
                activeApartmentId={101}
            />
        )

        await waitFor(() =>
            expect(
                screen.getByText(/cached map data no longer matches/i)
            ).toBeInTheDocument()
        )
        expect(
            screen.getByText("Map context not ready", {
                selector: "strong"
            })
        ).toBeInTheDocument()
        expect(mapDataCacheMock.invalidateMapDataSnapshot).toHaveBeenCalled()
        expect(
            screen.getByRole("button", { name: /refresh map data/i })
        ).toBeDisabled()
        expect(screen.queryByRole("button", { name: /999 pin/i })).toBeNull()
    })

    it("toggles Leaflet POI markers by category without removing the others", async () => {
        useMapDataState.apartments = alignedMapData
        useMapDataState.sourceState = "api"

        render(
            <MapTab
                apartments={boardApartments}
                dataSource="api"
                loading={false}
                onOpenDrawer={vi.fn()}
                onCloseDrawer={vi.fn()}
                visible
                activeApartmentId={101}
            />
        )

        await waitFor(() =>
            expect(
                screen.getByRole("button", { name: /key food poi/i })
            ).toBeInTheDocument()
        )
        expect(
            screen.getByRole("button", { name: /grand st subway poi/i })
        ).toBeInTheDocument()

        fireEvent.click(screen.getByRole("checkbox", { name: /grocery/i }))

        await waitFor(() =>
            expect(
                screen.queryByRole("button", { name: /key food poi/i })
            ).toBeNull()
        )
        expect(
            screen.getByRole("button", { name: /grand st subway poi/i })
        ).toBeInTheDocument()
    })
})
