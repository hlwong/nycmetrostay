import {
    cleanup,
    render,
    screen,
    waitFor,
    within
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import App from "./App"
import { defaultPreferences } from "./api"
import { Card, CardContent } from "./components/ui/card"
import { demoApartments } from "./data"
import type { Apartment, MapDataApartment } from "./types"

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
            getPanes: vi.fn(() => panes)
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

vi.mock("./components/MapTab", () => ({
    default: ({
        onOpenDrawer
    }: {
        onOpenDrawer: (
            mode: "edit" | "add" | "review",
            apartmentId?: number
        ) => void
    }) => (
        <section aria-label="Interactive map view">
            <Card className="p-4">
                <CardContent className="flex flex-col gap-2 p-0">
                    <p className="eyebrow">Map source</p>
                    <strong>Cached browser snapshot</strong>
                </CardContent>
            </Card>
            <button type="button" onClick={() => onOpenDrawer("edit", 101)}>
                145 Bergen St, Brooklyn, NY pin
            </button>
        </section>
    )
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

const mapApartment: MapDataApartment = {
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

const boardApartments: Apartment[] = [
    {
        ...demoApartments[0],
        id: 101,
        addressInput: demoApartments[0].addressInput,
        addressNormalized: demoApartments[0].addressNormalized,
        latitude: demoApartments[0].latitude,
        longitude: demoApartments[0].longitude
    },
    { ...demoApartments[1], latitude: null, longitude: null }
]

describe("App map integration", () => {
    it("keeps map-origin refresh scoped to map_data through the property sheet and drawer", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )

        idbKeyvalMock.store.set(
            "nycmetrostay.frontend.apartments.snapshot",
            boardApartments
        )
        idbKeyvalMock.store.set("nycmetrostay.frontend.map-data.snapshot", [
            mapApartment
        ])

        const refreshedApartment = {
            ...boardApartments[0],
            vendorRefreshedAt: "2026-05-03T03:00:00.000Z"
        }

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

                if (url === "/api/preferences" && method === "GET") {
                    return new Response(
                        JSON.stringify({ data: defaultPreferences }),
                        {
                            status: 200,
                            headers: {
                                "Content-Type": "application/json"
                            }
                        }
                    )
                }

                if (
                    url === "/api/apartments/101/refresh" &&
                    method === "POST"
                ) {
                    const body = JSON.parse(String(init?.body)) as {
                        domains: string[]
                    }
                    expect(body.domains).toEqual(["map_data"])
                    return new Response(
                        JSON.stringify({ data: refreshedApartment }),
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

        render(<App />)

        await waitFor(() =>
            expect(
                screen.getByText("Cached browser snapshot", {
                    selector: "strong"
                })
            ).toBeInTheDocument()
        )

        const pinButton = within(
            screen.getByRole("region", { name: /interactive map view/i })
        ).getByRole("button", {
            name: /145 bergen st, brooklyn, ny pin/i
        })
        await user.click(pinButton)

        const propertySheetHeading = screen.getByRole("heading", {
            name: /145 bergen st, brooklyn, ny/i,
            level: 2
        })
        const propertySheet = propertySheetHeading.closest("aside")
        expect(propertySheet).not.toBeNull()
        expect(
            within(propertySheet as HTMLElement).getByRole("button", {
                name: /^refresh map data$/i
            })
        ).toBeInTheDocument()

        await user.click(
            within(propertySheet as HTMLElement).getByRole("button", {
                name: /^edit details$/i
            })
        )

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/opened from map tab/i)
        expect(drawer).toHaveTextContent(/cached browser snapshot/i)
        const refreshButtons = within(drawer).getAllByRole("button", {
            name: /refresh map data/i
        })
        expect(refreshButtons.length).toBeGreaterThan(0)

        await user.click(refreshButtons[0])

        await waitFor(() =>
            expect(drawer).toHaveTextContent(/live backend data/i)
        )
        expect(fetchSpy).toHaveBeenCalledWith(
            "/api/apartments/101/refresh",
            expect.objectContaining({
                method: "POST"
            })
        )
    })
})
