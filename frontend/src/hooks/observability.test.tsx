import { act, cleanup, render, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { defaultPreferences } from "../api"
import { demoApartments } from "../data"
import type { Apartment, MapDataApartment } from "../types"
import { useApartments } from "./useApartments"
import { useMapData } from "./useMapData"
import { usePreferences } from "./usePreferences"

const apiMock = vi.hoisted(() => ({
    loadApartments: vi.fn(),
    saveApartment: vi.fn(),
    refreshApartments: vi.fn(),
    loadPreferences: vi.fn(),
    savePreferences: vi.fn(),
    emitOperationalTelemetry: vi.fn(),
    setOperationalFlowContext: vi.fn()
}))

const mapCacheMock = vi.hoisted(() => ({
    loadMapDataSnapshot: vi.fn(),
    persistMapDataSnapshot: vi.fn(),
    invalidateMapDataSnapshot: vi.fn()
}))

vi.mock("../api", async () => {
    const actual = await vi.importActual<typeof import("../api")>("../api")

    return {
        ...actual,
        loadApartments: apiMock.loadApartments,
        saveApartment: apiMock.saveApartment,
        refreshApartments: apiMock.refreshApartments,
        loadPreferences: apiMock.loadPreferences,
        savePreferences: apiMock.savePreferences,
        emitOperationalTelemetry: apiMock.emitOperationalTelemetry,
        setOperationalFlowContext: apiMock.setOperationalFlowContext
    }
})

vi.mock("../map/map-data-cache", () => ({
    loadMapDataSnapshot: mapCacheMock.loadMapDataSnapshot,
    persistMapDataSnapshot: mapCacheMock.persistMapDataSnapshot,
    invalidateMapDataSnapshot: mapCacheMock.invalidateMapDataSnapshot
}))

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    vi.restoreAllMocks()
})

function createHarness<T>(useHook: () => T, onReady: (value: T) => void) {
    function Harness() {
        onReady(useHook())
        return null
    }

    return Harness
}

describe("frontend observability hooks", () => {
    it("emits apartment save telemetry with request ids and fallback outcomes", async () => {
        let hook: ReturnType<typeof useApartments> | undefined
        const setFlashMessage = vi.fn()
        const setErrorState = vi.fn()
        const closeDrawer = vi.fn()

        apiMock.saveApartment.mockResolvedValueOnce({
            apartment: demoApartments[0],
            source: "api",
            sourceState: "api",
            requestId: "req-save-1"
        })

        const Harness = createHarness(
            () =>
                useApartments({
                    initialApartments: demoApartments,
                    initialSource: "demo",
                    setFlashMessage,
                    setErrorState
                }),
            value => {
                hook = value
            }
        )

        render(<Harness />)

        await waitFor(() => expect(hook).toBeDefined())

        if (!hook) {
            throw new Error("hook not defined")
        }
        const saveApartmentHook = hook
        await act(async () => {
            await saveApartmentHook.handleSaveApartment(
                demoApartments[0] as Apartment,
                false,
                closeDrawer
            )
        })

        expect(apiMock.emitOperationalTelemetry).toHaveBeenCalledWith(
            expect.objectContaining({
                event_name: "apartment_save",
                flow_name: "apartment_save",
                outcome: "success",
                request_id: "req-save-1"
            })
        )

        apiMock.emitOperationalTelemetry.mockClear()
        apiMock.saveApartment.mockResolvedValueOnce({
            apartment: demoApartments[0],
            source: "demo",
            sourceState: "cache",
            requestId: "req-save-2"
        })

        if (!hook) {
            throw new Error("hook not defined")
        }
        const fallbackApartmentHook = hook
        await act(async () => {
            await fallbackApartmentHook.handleSaveApartment(
                demoApartments[0] as Apartment,
                false,
                closeDrawer
            )
        })

        expect(apiMock.emitOperationalTelemetry).toHaveBeenCalledWith(
            expect.objectContaining({
                event_name: "apartment_save",
                flow_name: "apartment_save",
                outcome: "fallback",
                request_id: "req-save-2"
            })
        )
        expect(setErrorState).toHaveBeenCalled()
    })

    it("emits preference save and apartment reload telemetry", async () => {
        let hook: ReturnType<typeof usePreferences> | undefined
        const setDataSource = vi.fn()
        const setApartments = vi.fn()
        const setFlashMessage = vi.fn()

        apiMock.loadPreferences.mockResolvedValueOnce({
            preferences: defaultPreferences,
            source: "api",
            requestId: "req-load-prefs"
        })
        apiMock.savePreferences.mockResolvedValueOnce({
            preferences: {
                ...defaultPreferences,
                budgetMin: 3100
            },
            source: "api",
            requestId: "req-pref-save"
        })
        apiMock.loadApartments.mockResolvedValueOnce({
            apartments: demoApartments,
            source: "api",
            sourceState: "api",
            requestId: "req-apartment-load"
        })

        const Harness = createHarness(
            () => usePreferences(),
            value => {
                hook = value
            }
        )

        render(<Harness />)

        await waitFor(() => expect(hook).toBeDefined())

        if (!hook) {
            throw new Error("hook not defined")
        }
        const preferencesHook = hook
        await act(async () => {
            await preferencesHook.handleSavePreferences(
                {
                    ...defaultPreferences,
                    budgetMin: 3100
                },
                setDataSource,
                setApartments,
                setFlashMessage
            )
        })

        expect(apiMock.emitOperationalTelemetry).toHaveBeenCalledWith(
            expect.objectContaining({
                event_name: "preferences_save",
                flow_name: "preferences_save",
                outcome: "success",
                request_id: "req-pref-save"
            })
        )
        expect(apiMock.emitOperationalTelemetry).toHaveBeenCalledWith(
            expect.objectContaining({
                event_name: "apartment_load",
                flow_name: "apartment_load",
                outcome: "success",
                request_id: "req-apartment-load"
            })
        )
        expect(setFlashMessage).toHaveBeenCalled()
    })

    it("emits map refresh telemetry for demo fallback and api refresh success", async () => {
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
            poiPoints: [],
            routePolyline: null
        }

        mapCacheMock.loadMapDataSnapshot.mockResolvedValueOnce([mapApartment])
        apiMock.refreshApartments.mockResolvedValueOnce({
            apartments: [demoApartments[0]],
            source: "api",
            sourceState: "api",
            requestId: "req-refresh-1"
        })

        vi.spyOn(global, "fetch").mockImplementation(async () => {
            return new Response(JSON.stringify({ data: [mapApartment] }), {
                status: 200,
                headers: {
                    "Content-Type": "application/json",
                    "X-Request-Id": "req-map-load-1"
                }
            })
        })

        let hook: ReturnType<typeof useMapData> | undefined
        const Harness = createHarness(
            () => useMapData(true),
            value => {
                hook = value
            }
        )

        render(<Harness />)

        await waitFor(() => expect(hook).toBeDefined())

        await waitFor(() =>
            expect(apiMock.emitOperationalTelemetry).toHaveBeenCalledWith(
                expect.objectContaining({
                    event_name: "map_refresh",
                    flow_name: "map_refresh",
                    outcome: "fallback",
                    context: expect.objectContaining({
                        source_state: "demo"
                    })
                })
            )
        )

        apiMock.emitOperationalTelemetry.mockClear()

        if (!hook) {
            throw new Error("hook not defined")
        }
        const mapHook = hook
        await act(async () => {
            await mapHook.refreshMapData()
        })

        expect(apiMock.emitOperationalTelemetry).toHaveBeenCalledWith(
            expect.objectContaining({
                event_name: "map_refresh",
                flow_name: "map_refresh",
                outcome: "fallback",
                request_id: "req-map-load-1",
                context: expect.objectContaining({
                    source_state: "demo"
                })
            })
        )
    })
})
