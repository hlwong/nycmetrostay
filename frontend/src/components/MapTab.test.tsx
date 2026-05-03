import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { demoApartments } from "../data"
import type { Apartment, MapDataApartment } from "../types"
import MapTab from "./MapTab"

const idbKeyvalMock = vi.hoisted(() => {
    const store = new Map<string, unknown>()

    return {
        store,
        get: vi.fn(async (key: string) => store.get(key)),
        set: vi.fn(async (key: string, value: unknown) => {
            store.set(key, JSON.parse(JSON.stringify(value)))
        }),
        del: vi.fn(async (key: string) => {
            store.delete(key)
        }),
        keys: vi.fn(async () => Array.from(store.keys()))
    }
})

const leafletMock = vi.hoisted(() => {
    type Bounds = {
        contains: (value: { lat: number; lng: number }) => boolean
    }

    function createBounds(
        south = 40.5,
        west = -74.3,
        north = 40.9,
        east = -73.7
    ): Bounds {
        return {
            contains(value) {
                return (
                    value.lat >= south &&
                    value.lat <= north &&
                    value.lng >= west &&
                    value.lng <= east
                )
            }
        }
    }

    function toBounds(input: unknown): Bounds {
        if (
            Array.isArray(input) &&
            input.length === 2 &&
            Array.isArray(input[0]) &&
            Array.isArray(input[1])
        ) {
            const south = Number(input[0][0])
            const west = Number(input[0][1])
            const north = Number(input[1][0])
            const east = Number(input[1][1])
            return createBounds(south, west, north, east)
        }
        return createBounds()
    }

    function createMap(host?: HTMLElement) {
        let bounds = createBounds()
        const handlers = new Map<string, Set<(...args: unknown[]) => void>>()
        const container = host ?? document.createElement("div")
        const panes = {
            overlayPane: document.createElement("div")
        }
        container.appendChild(panes.overlayPane)

        return {
            on: vi.fn(
                (event: string, handler: (...args: unknown[]) => void) => {
                    const listeners = handlers.get(event) ?? new Set()
                    listeners.add(handler)
                    handlers.set(event, listeners)
                }
            ),
            off: vi.fn(
                (event: string, handler: (...args: unknown[]) => void) => {
                    handlers.get(event)?.delete(handler)
                }
            ),
            remove: vi.fn(() => {
                handlers.clear()
            }),
            invalidateSize: vi.fn(),
            fitBounds: vi.fn((nextBounds: unknown) => {
                bounds = toBounds(nextBounds)
            }),
            setView: vi.fn(() => {
                bounds = createBounds()
            }),
            getBounds: vi.fn(() => bounds),
            getSize: vi.fn(() => ({ x: 960, y: 720 })),
            latLngToContainerPoint: vi.fn(([lat, lng]: [number, number]) => ({
                x: (lng + 74.05) * 900 + 480,
                y: (40.85 - lat) * 900 + 360
            })),
            distance: vi.fn(
                (
                    [lat1, lng1]: [number, number],
                    [lat2, lng2]: [number, number]
                ) => {
                    const latMiles = (lat2 - lat1) * 69
                    const lngMiles = (lng2 - lng1) * 52
                    return Math.hypot(latMiles, lngMiles) * 1609.34
                }
            ),
            getContainer: vi.fn(() => container),
            getPanes: vi.fn(() => panes),
            fire(event: string) {
                for (const handler of handlers.get(event) ?? []) {
                    handler()
                }
            }
        }
    }

    return {
        DomEvent: {
            disableClickPropagation: vi.fn(() => undefined),
            disableScrollPropagation: vi.fn(() => undefined)
        },
        map: vi.fn((host?: HTMLElement) => createMap(host)),
        tileLayer: vi.fn(() => ({
            addTo: vi.fn()
        })),
        latLng: vi.fn((lat: number, lng: number) => ({ lat, lng })),
        __createBounds: createBounds
    }
})

vi.mock("idb-keyval", () => ({
    get: idbKeyvalMock.get,
    set: idbKeyvalMock.set,
    del: idbKeyvalMock.del,
    keys: idbKeyvalMock.keys
}))

vi.mock("leaflet", () => ({
    default: leafletMock,
    ...leafletMock
}))

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    idbKeyvalMock.store.clear()
})

const boardApartments: Apartment[] = [
    demoApartments[0],
    { ...demoApartments[1], latitude: null, longitude: null }
]

const cachedMapData: MapDataApartment[] = [
    {
        id: 101,
        addressInput: demoApartments[0].addressInput,
        latitude: demoApartments[0].latitude ?? 0,
        longitude: demoApartments[0].longitude ?? 0,
        finalDecisionScore: demoApartments[0].finalDecisionScore ?? 0,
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

function mockMapApi(resolvedMapData: MapDataApartment[]) {
    return vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
        const url =
            typeof input === "string"
                ? input
                : input instanceof URL
                  ? input.toString()
                  : input.url
        const method = init?.method ?? "GET"

        if (url === "/api/map-data" && method === "GET") {
            return new Response(JSON.stringify({ data: resolvedMapData }), {
                status: 200,
                headers: {
                    "Content-Type": "application/json"
                }
            })
        }

        if (url === "/api/apartments/101/refresh" && method === "POST") {
            const body = JSON.parse(String(init?.body)) as {
                domains: string[]
            }
            expect(body.domains).toContain("map_data")
            return new Response(
                JSON.stringify({
                    data: demoApartments[0]
                }),
                {
                    status: 200,
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            )
        }

        throw new Error(`Unexpected fetch: ${method} ${url}`)
    })
}

describe("MapTab", () => {
    it("loads the cached snapshot, shows POI layers, and opens the drawer from a pin", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            cachedMapData
        )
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
                screen.getByText("Cached browser snapshot", {
                    selector: "strong"
                })
            ).toBeInTheDocument()
        )
        expect(
            screen.getByText("1 apartment not shown", {
                selector: ".map-missing-badge"
            })
        ).toBeInTheDocument()
        expect(
            document.querySelectorAll(".map-poi-dot").length
        ).toBeGreaterThan(0)

        const pinButton = await screen.findByRole("button", {
            name: /145 bergen st, brooklyn, ny pin/i
        })
        expect(pinButton).toBeEnabled()
        pinButton.click()

        expect(onOpenDrawer).toHaveBeenCalledWith("edit", 101)
    })

    it("seeds demo map data when the cached snapshot has no renderable coordinates", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            []
        )
        mockMapApi([])

        render(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
                loading={false}
                onOpenDrawer={vi.fn()}
                onCloseDrawer={vi.fn()}
                visible
                activeApartmentId={101}
            />
        )

        await waitFor(() =>
            expect(
                screen.getByText("Demo fallback", {
                    selector: "strong"
                })
            ).toBeInTheDocument()
        )
        expect(
            await screen.findByRole("button", {
                name: /145 bergen st, brooklyn, ny pin/i
            })
        ).toBeInTheDocument()
        expect(
            screen.getByRole("button", { name: /refresh map data/i })
        ).toBeEnabled()
    })

    it("re-centers the map when the tab becomes visible", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            cachedMapData
        )

        const view = render(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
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
                dataSource="demo"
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
                    [cachedMapData[0].latitude - 0.01, cachedMapData[0].longitude - 0.01],
                    [cachedMapData[0].latitude + 0.01, cachedMapData[0].longitude + 0.01]
                ],
                { padding: [48, 48] }
            )
        )
    })

    it("subscribes to settle events so markers stay pinned after drags and zooms", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            cachedMapData
        )

        render(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
                loading={false}
                onOpenDrawer={vi.fn()}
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

        const mapInstance = leafletMock.map.mock.results[0]?.value as {
            on: ReturnType<typeof vi.fn>
        }

        expect(mapInstance.on).toHaveBeenCalledWith(
            "moveend",
            expect.any(Function)
        )
        expect(mapInstance.on).toHaveBeenCalledWith(
            "zoomend",
            expect.any(Function)
        )
    })

    it("opens a POI popover and drawer from a clickable POI dot", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            cachedMapData
        )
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
                screen.getByText("Cached browser snapshot", {
                    selector: "strong"
                })
            ).toBeInTheDocument()
        )

        const poiButton = screen.getByRole("button", {
            name: /key food poi/i
        })
        poiButton.click()

        await waitFor(() =>
            expect(screen.getByText("Key Food")).toBeInTheDocument()
        )
        expect(screen.getByText(/3 min walk/i)).toBeInTheDocument()

        screen.getByRole("button", { name: /open apartment/i }).click()
        expect(onOpenDrawer).toHaveBeenCalledWith("edit", 101)
    })

    it("dismisses the POI popover on outside click and Escape", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            cachedMapData
        )

        render(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
                loading={false}
                onOpenDrawer={vi.fn()}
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

        screen.getByRole("button", { name: /key food poi/i }).click()
        await waitFor(() =>
            expect(screen.getByText("Key Food")).toBeInTheDocument()
        )

        fireEvent.keyDown(document, { key: "Escape" })
        await waitFor(() =>
            expect(
                screen.queryByRole("button", { name: /open apartment/i })
            ).not.toBeInTheDocument()
        )

        screen.getByRole("button", { name: /key food poi/i }).click()
        await waitFor(() =>
            expect(screen.getByText("Key Food")).toBeInTheDocument()
        )

        fireEvent.pointerDown(document.body)
        await waitFor(() =>
            expect(
                screen.queryByRole("button", { name: /open apartment/i })
            ).not.toBeInTheDocument()
        )
    })

    it("refreshes map data explicitly and updates POI and route controls", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            cachedMapData
        )
        const fetchSpy = mockMapApi([
            {
                ...cachedMapData[0],
                poiPoints: [
                    {
                        ...cachedMapData[0].poiPoints[0],
                        name: "Updated Grocery"
                    }
                ]
            }
        ])

        render(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
                loading={false}
                onOpenDrawer={vi.fn()}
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

        await screen.getByRole("radio", { name: /neighborhood/i }).click()
        await waitFor(() =>
            expect(
                document.querySelectorAll(".map-route-path").length
            ).toBeGreaterThan(0)
        )
        await waitFor(() =>
            expect(
                document.querySelector(".map-route-path")?.getAttribute("class")
            ).toContain("map-route-dashed")
        )

        await screen.getByRole("button", { name: /refresh map data/i }).click()

        await waitFor(() =>
            expect(
                screen.getByText(/live backend snapshot/i, {
                    selector: "span"
                })
            ).toBeInTheDocument()
        )
        expect(fetchSpy).toHaveBeenCalledWith(
            "/api/apartments/101/refresh",
            expect.objectContaining({
                method: "POST"
            })
        )
        expect(fetchSpy).toHaveBeenCalledWith("/api/map-data")
        expect(document.querySelector(".poi-grocery")).toBeInTheDocument()
    })

    it("toggles POI layers without removing other categories", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            cachedMapData
        )

        render(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
                loading={false}
                onOpenDrawer={vi.fn()}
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

        expect(
            document.querySelectorAll(".map-poi-dot.poi-grocery").length
        ).toBeGreaterThan(0)
        expect(
            document.querySelectorAll(".map-poi-dot.poi-subway").length
        ).toBeGreaterThan(0)

        await screen.getByRole("checkbox", { name: /grocery/i }).click()

        await waitFor(() =>
            expect(
                document.querySelectorAll(".map-poi-dot.poi-grocery").length
            ).toBe(0)
        )
        expect(
            document.querySelectorAll(".map-poi-dot.poi-subway").length
        ).toBeGreaterThan(0)
    })

    it("shows a refresh failure banner and keeps the cached map layers visible", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            cachedMapData
        )

        const fetchSpy = vi
            .spyOn(global, "fetch")
            .mockImplementation(async (input, init) => {
                const url =
                    typeof input === "string"
                        ? input
                        : input instanceof URL
                          ? input.toString()
                          : input.url
                const method = init?.method ?? "GET"

                if (
                    url === "/api/apartments/101/refresh" &&
                    method === "POST"
                ) {
                    return new Response("{}", {
                        status: 500,
                        headers: {
                            "Content-Type": "application/json"
                        }
                    })
                }

                throw new Error(`Unexpected fetch: ${method} ${url}`)
            })

        render(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
                loading={false}
                onOpenDrawer={vi.fn()}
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

        await screen.getByRole("button", { name: /refresh map data/i }).click()

        await waitFor(() =>
            expect(
                screen.getByText(/failed to refresh map data/i)
            ).toBeInTheDocument()
        )
        expect(fetchSpy).toHaveBeenCalledWith(
            "/api/apartments/101/refresh",
            expect.objectContaining({
                method: "POST"
            })
        )
        expect(document.querySelector(".map-poi-dot")).toBeInTheDocument()
    })

    it("rehydrates from the backend after the cached snapshot is invalidated", async () => {
        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.map-data.snapshot",
            cachedMapData
        )
        const fetchSpy = mockMapApi([
            {
                ...cachedMapData[0],
                poiPoints: [
                    {
                        ...cachedMapData[0].poiPoints[0],
                        name: "Fresh Grocery"
                    }
                ]
            }
        ])

        const view = render(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
                loading={false}
                onOpenDrawer={vi.fn()}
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

        idbKeyvalMock.store.delete("nycmetrostay.frontend.map-data.snapshot")

        view.rerender(
            <MapTab
                apartments={boardApartments}
                dataSource="demo"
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
                dataSource="demo"
                loading={false}
                onOpenDrawer={vi.fn()}
                onCloseDrawer={vi.fn()}
                visible
                activeApartmentId={101}
            />
        )

        await waitFor(() =>
            expect(
                screen.getByText("Backend-connected", {
                    selector: "strong"
                })
            ).toBeInTheDocument()
        )
        expect(fetchSpy).toHaveBeenCalledWith("/api/map-data")
        expect(document.querySelector(".poi-grocery")).toBeInTheDocument()
    })
})
