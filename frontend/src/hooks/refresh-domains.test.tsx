import { act, cleanup, render, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { demoApartments } from "../data"
import { useApartments } from "./useApartments"
import { useFilters } from "./useFilters"

const apiMock = vi.hoisted(() => ({
    loadApartments: vi.fn(),
    saveApartment: vi.fn(),
    refreshApartments: vi.fn(),
    emitOperationalTelemetry: vi.fn(),
    setOperationalFlowContext: vi.fn()
}))

const mapCacheMock = vi.hoisted(() => ({
    invalidateMapDataSnapshot: vi.fn()
}))

vi.mock("../api", async () => {
    const actual = await vi.importActual<typeof import("../api")>("../api")

    return {
        ...actual,
        loadApartments: apiMock.loadApartments,
        saveApartment: apiMock.saveApartment,
        refreshApartments: apiMock.refreshApartments,
        emitOperationalTelemetry: apiMock.emitOperationalTelemetry,
        setOperationalFlowContext: apiMock.setOperationalFlowContext
    }
})

vi.mock("../map/map-data-cache", () => ({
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

describe("refresh domain defaults", () => {
    it("keeps vendor out of the useApartments default refresh set", async () => {
        let hook: ReturnType<typeof useApartments> | undefined

        apiMock.refreshApartments.mockResolvedValue({
            apartments: demoApartments,
            source: "api",
            sourceState: "api",
            requestId: "req-refresh-defaults",
            results: demoApartments.map(apartment => ({
                id: apartment.id,
                success: true,
                apartment
            }))
        })

        const Harness = createHarness(
            () =>
                useApartments({
                    initialApartments: demoApartments,
                    initialSource: "api",
                    setFlashMessage: vi.fn(),
                    setErrorState: vi.fn()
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

        expect(hook.refreshDomains).toEqual([
            "geocode",
            "commute",
            "subway",
            "poi"
        ])

        await act(async () => {
            await hook?.handleRefreshVisible([demoApartments[0]])
        })

        expect(apiMock.refreshApartments).toHaveBeenCalledWith(
            [demoApartments[0].id],
            ["geocode", "commute", "subway", "poi"]
        )
    })

    it("keeps vendor opt-in in the useFilters default refresh set", async () => {
        let hook: ReturnType<typeof useFilters> | undefined

        const Harness = createHarness(
            () => useFilters(demoApartments),
            value => {
                hook = value
            }
        )

        render(<Harness />)

        await waitFor(() => expect(hook).toBeDefined())

        if (!hook) {
            throw new Error("hook not defined")
        }

        expect(hook.refreshDomains).toEqual([
            "geocode",
            "commute",
            "subway",
            "poi"
        ])

        act(() => {
            hook?.toggleRefreshDomain("vendor")
        })

        await waitFor(() =>
            expect(hook?.refreshDomains).toEqual([
                "geocode",
                "commute",
                "subway",
                "poi",
                "vendor"
            ])
        )
    })
})
