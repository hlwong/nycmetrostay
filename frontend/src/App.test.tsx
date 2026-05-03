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
import { demoApartments } from "./data"
import type { Apartment } from "./types"
import {
    compareApartments,
    computeReviewAdjustment,
    filterApartments
} from "./workbench"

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

vi.mock("./components/MapTab", () => ({
    default: function MockMapTab({
        apartments,
        onOpenDrawer,
        onCloseDrawer
    }: {
        apartments: Apartment[]
        onOpenDrawer: (
            mode: "add" | "edit" | "review",
            apartmentId?: number
        ) => void
        onCloseDrawer: () => void
    }) {
        const firstApartment = apartments[0] ?? null

        return (
            <section className="map-panel" aria-label="Map view placeholder">
                <button
                    className="secondary-button"
                    type="button"
                    disabled={firstApartment == null}
                    onClick={() =>
                        firstApartment
                            ? onOpenDrawer("edit", firstApartment.id)
                            : undefined
                    }
                >
                    Open first apartment
                </button>
                <button
                    className="secondary-button"
                    type="button"
                    onClick={onCloseDrawer}
                >
                    Dismiss drawer
                </button>
            </section>
        )
    }
}))

vi.mock("idb-keyval", () => ({
    get: idbKeyvalMock.get,
    set: idbKeyvalMock.set,
    del: idbKeyvalMock.del,
    keys: idbKeyvalMock.keys
}))

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    idbKeyvalMock.store.clear()
})

describe("comparison workbench", () => {
    it("uses the default sort order and hides rejected apartments by default", () => {
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        const headers = [
            screen.getByTestId("apartment-column-101"),
            screen.getByTestId("apartment-column-102"),
            screen.getByTestId("apartment-column-103")
        ]

        expect(headers[0]).toHaveTextContent("145 Bergen St, Brooklyn, NY")
        expect(headers[1]).toHaveTextContent("310 Malcolm X Blvd, Brooklyn, NY")
        expect(headers[2]).toHaveTextContent("22 India St, Brooklyn, NY")
        expect(
            screen.queryByText("77-12 Roosevelt Ave, Queens, NY")
        ).not.toBeInTheDocument()
    })

    it("applies rejected and must-have failure filters with the expected defaults", () => {
        const sorted = [...demoApartments].sort(compareApartments)

        const defaultVisible = filterApartments(sorted, {
            showRejected: false,
            hideMustHaveFailures: false,
            workflowFilter: "all"
        })

        const shortlistedOnly = filterApartments(sorted, {
            showRejected: true,
            hideMustHaveFailures: false,
            workflowFilter: "shortlist"
        })

        const touredOnly = filterApartments(sorted, {
            showRejected: true,
            hideMustHaveFailures: false,
            workflowFilter: "toured"
        })

        expect(defaultVisible.map(apartment => apartment.id)).toEqual([
            101, 103, 102
        ])
        expect(shortlistedOnly.map(apartment => apartment.id)).toEqual([101])
        expect(touredOnly.map(apartment => apartment.id)).toEqual([102])
    })

    it("keeps keyboard focus inside the drawer and restores focus to the trigger on close", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        const addButton = screen.getAllByRole("button", {
            name: /add apartment/i
        })[0]
        await user.click(addButton)

        await waitFor(() =>
            expect(screen.getByLabelText("Address")).toHaveFocus()
        )

        const drawer = screen.getByRole("dialog")
        for (let index = 0; index < 24; index += 1) {
            await user.tab()
            expect(drawer.contains(document.activeElement)).toBe(true)
        }

        await user.keyboard("{Escape}")
        expect(addButton).toHaveFocus()
    })

    it("shows live backend provenance in the board drawer", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )
        const _fetchSpy = vi
            .spyOn(global, "fetch")
            .mockImplementation(async (input, init) => {
                const url =
                    typeof input === "string"
                        ? input
                        : input instanceof URL
                          ? input.toString()
                          : input.url
                const method = init?.method ?? "GET"

                if (url === "/api/apartments" && method === "GET") {
                    return new Response(
                        JSON.stringify({ data: demoApartments }),
                        {
                            status: 200,
                            headers: {
                                "Content-Type": "application/json"
                            }
                        }
                    )
                }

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

                throw new Error(`Unexpected fetch: ${method} ${url}`)
            })

        render(<App />)

        await waitFor(() =>
            expect(
                screen.getAllByRole("button", { name: /^edit$/i }).length
            ).toBeGreaterThan(0)
        )

        await user.click(screen.getAllByRole("button", { name: /^edit$/i })[0])

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/live backend data/i)
        expect(drawer).toHaveTextContent(/opened from board tab/i)
        expect(
            within(drawer).queryByRole("button", {
                name: /^refresh map data$/i
            })
        ).not.toBeInTheDocument()
    })

    it("shows demo fallback provenance in the board drawer", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        await user.click(screen.getAllByRole("button", { name: /^edit$/i })[0])

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/demo fallback/i)
        expect(drawer).toHaveTextContent(/opened from board tab/i)
    })

    it("shows cached snapshot provenance and refresh controls in the map drawer", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )

        const snapshotApartment = {
            ...demoApartments[0],
            id: 250,
            latitude: 40.72,
            longitude: -73.98
        }
        idbKeyvalMock.store.set("nycmetrostay.frontend.apartments.snapshot", [
            snapshotApartment
        ])

        const refreshedApartment = {
            ...snapshotApartment,
            vendorRefreshedAt: "2026-05-02T10:00:00.000Z"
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

                if (
                    url === "/api/apartments/250/refresh" &&
                    method === "POST"
                ) {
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

                throw new Error(`Unexpected fetch: ${method} ${url}`)
            })

        render(<App />)

        await user.click(screen.getAllByRole("tab", { name: /^map$/i })[0])
        await waitFor(() =>
            expect(
                screen.getByRole("button", { name: /open first apartment/i })
            ).toBeEnabled()
        )

        await user.click(
            screen.getByRole("button", { name: /open first apartment/i })
        )

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/cached browser snapshot/i)
        expect(drawer).toHaveTextContent(/opened from map tab/i)
        expect(
            within(drawer).getByRole("button", {
                name: /refresh map data/i
            })
        ).toBeInTheDocument()

        await user.click(
            within(drawer).getByRole("button", { name: /refresh map data/i })
        )

        await waitFor(() =>
            expect(screen.getByRole("dialog")).toHaveTextContent(
                /live backend data/i
            )
        )
        expect(fetchSpy).toHaveBeenCalledWith(
            "/api/apartments/250/refresh",
            expect.objectContaining({
                method: "POST"
            })
        )
    })

    it("shows inferred source identity for recognized listing URLs", async () => {
        const listingUrl =
            "https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k?featured=1&utm_campaign=rental_listing&utm_medium=share&utm_source=web&lstt=5cz0bfzB37WoCGfeyeHFgIbAmROSLQ29R3pSEmfDoWtmGH_7ce_tUE0wiUE13_PI_DoiHPEgJjA713N2"
        const inferredApartment: Apartment = {
            ...demoApartments[0],
            id: 902,
            addressInput: "450 West 42nd St, New York, NY",
            addressNormalized: "450 West 42nd St, New York, NY",
            listingUrl,
            sourceName: "StreetEasy",
            sourceListingId: "SE-39K"
        }

        render(
            <App initialApartments={[inferredApartment]} initialSource="api" />
        )

        expect(screen.getByText("StreetEasy · SE-39K")).toBeInTheDocument()
        expect(screen.getByTestId("apartment-column-902")).toHaveTextContent(
            "450 West 42nd St, New York, NY"
        )

        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )
        await user.click(
            within(screen.getByTestId("apartment-column-902")).getByRole(
                "button",
                { name: /^edit$/i }
            )
        )

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/listing source/i)
        expect(drawer).toHaveTextContent(/streeteasy · se-39k/i)
    })

    it("shows manual source entry for an unrecognized listing URL", async () => {
        const inferredApartment: Apartment = {
            ...demoApartments[0],
            id: 903,
            addressInput: "123 Example St, Brooklyn, NY",
            addressNormalized: "123 Example St, Brooklyn, NY",
            listingUrl: "https://example.com/listing/123",
            sourceName: "",
            sourceListingId: ""
        }

        render(
            <App initialApartments={[inferredApartment]} initialSource="api" />
        )

        expect(screen.getByText("Manual entry")).toBeInTheDocument()
        expect(screen.getByTestId("apartment-column-903")).toHaveTextContent(
            "123 Example St, Brooklyn, NY"
        )

        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )
        await user.click(
            within(screen.getByTestId("apartment-column-903")).getByRole(
                "button",
                { name: /^edit$/i }
            )
        )

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/listing source/i)
        expect(drawer).toHaveTextContent(/manual entry/i)
    })

    it("auto-enriches newly created apartments and invalidates the map cache", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )

        idbKeyvalMock.store.set("nycmetrostay.frontend.map-data.snapshot", [
            {
                ...demoApartments[0],
                id: 777,
                latitude: 40.72,
                longitude: -73.98
            }
        ])

        const createdApartment: Apartment = {
            ...demoApartments[0],
            id: 901,
            addressInput: "901 Auto Enrich Ave, Brooklyn, NY",
            addressNormalized: "901 Auto Enrich Ave, Brooklyn, NY",
            listingUrl: "",
            sourceName: "",
            sourceListingId: "",
            latitude: 0,
            longitude: 0,
            geocodedAt: null,
            poiScoringRefreshedAt: null,
            poiDisplayRefreshedAt: null,
            poiRefreshedAt: null
        }
        const enrichedApartment: Apartment = {
            ...createdApartment,
            latitude: 40.715,
            longitude: -73.985,
            addressNormalized: "901 Auto Enrich Ave, Brooklyn, NY",
            geocodedAt: "2026-05-03T01:00:00.000Z",
            poiScoringRefreshedAt: "2026-05-03T01:01:00.000Z",
            poiDisplayRefreshedAt: "2026-05-03T01:01:00.000Z",
            poiRefreshedAt: "2026-05-03T01:01:00.000Z"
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

                if (url === "/api/apartments" && method === "POST") {
                    return new Response(
                        JSON.stringify({ data: createdApartment }),
                        {
                            status: 201,
                            headers: {
                                "Content-Type": "application/json"
                            }
                        }
                    )
                }

                if (
                    url === "/api/apartments/901/refresh" &&
                    method === "POST"
                ) {
                    const body = JSON.parse(String(init?.body)) as {
                        domains: string[]
                    }
                    expect(body.domains).toEqual(["geocode", "poi"])
                    return new Response(
                        JSON.stringify({ data: enrichedApartment }),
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

        render(<App initialApartments={demoApartments} initialSource="api" />)

        const openButton = screen.getAllByRole("button", {
            name: /add apartment/i
        })[0]
        await user.click(openButton)
        await waitFor(() =>
            expect(screen.getByLabelText("Address")).toHaveFocus()
        )

        await user.type(screen.getByLabelText("Address"), "901 Auto Enrich Ave")

        const drawer = screen.getByRole("dialog")
        await user.click(
            within(drawer).getByRole("button", { name: /^add apartment$/i })
        )

        await waitFor(() =>
            expect(
                screen.getByTestId("apartment-column-901")
            ).toBeInTheDocument()
        )
        await waitFor(() =>
            expect(fetchSpy).toHaveBeenCalledWith(
                "/api/apartments/901/refresh",
                expect.objectContaining({
                    method: "POST"
                })
            )
        )
        expect(fetchSpy).toHaveBeenCalledWith(
            "/api/apartments/901/refresh",
            expect.objectContaining({
                body: JSON.stringify({ domains: ["geocode", "poi"] })
            })
        )
        await waitFor(() =>
            expect(idbKeyvalMock.del).toHaveBeenCalledWith(
                "nycmetrostay.frontend.map-data.snapshot"
            )
        )
    })

    it("submits the listing url when adding a new apartment", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )

        const listingUrl =
            "https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k?featured=1&utm_campaign=rental_listing&utm_medium=share&utm_source=web&lstt=5cz0bfzB37WoCGfeyeHFgIbAmROSLQ29R3pSEmfDoWtmGH_7ce_tUE0wiUE13_PI_DoiHPEgJjA713N2"

        let submittedApartment: Apartment | null = null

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

                if (url === "/api/apartments" && method === "POST") {
                    submittedApartment = JSON.parse(
                        String(init?.body)
                    ) as Apartment
                    return new Response(
                        JSON.stringify({
                            data: {
                                ...submittedApartment,
                                id: 904,
                                sourceName: "StreetEasy",
                                sourceListingId: "SE-39K"
                            }
                        }),
                        {
                            status: 201,
                            headers: {
                                "Content-Type": "application/json"
                            }
                        }
                    )
                }

                if (
                    url === "/api/apartments/904/refresh" &&
                    method === "POST"
                ) {
                    return new Response(
                        JSON.stringify({
                            data: {
                                ...submittedApartment,
                                id: 904,
                                sourceName: "StreetEasy",
                                sourceListingId: "SE-39K",
                                latitude: 40.753,
                                longitude: -73.995,
                                geocodedAt: "2026-05-03T01:02:00.000Z",
                                poiScoringRefreshedAt:
                                    "2026-05-03T01:03:00.000Z",
                                poiDisplayRefreshedAt:
                                    "2026-05-03T01:03:00.000Z",
                                poiRefreshedAt: "2026-05-03T01:03:00.000Z"
                            }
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

        render(<App initialApartments={demoApartments} initialSource="api" />)

        await user.click(
            screen.getAllByRole("button", { name: /add apartment/i })[0]
        )
        await waitFor(() =>
            expect(screen.getByLabelText("Address")).toHaveFocus()
        )

        await user.type(screen.getByLabelText("Address"), "904 Test Ave")
        await user.type(screen.getByLabelText("Listing URL"), listingUrl)

        await user.click(
            within(screen.getByRole("dialog")).getByRole("button", {
                name: /^add apartment$/i
            })
        )

        await waitFor(() => expect(submittedApartment).not.toBeNull())
        const savedApartment = submittedApartment as unknown as Apartment
        expect(savedApartment.listingUrl).toBe(listingUrl)
        expect(fetchSpy).toHaveBeenCalledWith(
            "/api/apartments",
            expect.objectContaining({
                method: "POST",
                body: expect.stringContaining(`"listingUrl":"${listingUrl}"`)
            })
        )
        await waitFor(() =>
            expect(screen.getByText("StreetEasy · SE-39K")).toBeInTheDocument()
        )
    })

    it("submits the listing url when editing an apartment", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )

        const listingUrl =
            "https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k?featured=1&utm_campaign=rental_listing&utm_medium=share&utm_source=web&lstt=5cz0bfzB37WoCGfeyeHFgIbAmROSLQ29R3pSEmfDoWtmGH_7ce_tUE0wiUE13_PI_DoiHPEgJjA713N2"
        const apartment: Apartment = {
            ...demoApartments[0],
            id: 905,
            addressInput: "905 Existing Ave, Brooklyn, NY",
            addressNormalized: "905 Existing Ave, Brooklyn, NY",
            listingUrl: "",
            sourceName: "",
            sourceListingId: ""
        }

        let submittedApartment: Apartment | null = null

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

                if (url === "/api/apartments/905" && method === "PATCH") {
                    submittedApartment = JSON.parse(
                        String(init?.body)
                    ) as Apartment
                    return new Response(
                        JSON.stringify({
                            data: {
                                ...submittedApartment,
                                sourceName: "StreetEasy",
                                sourceListingId: "SE-39K"
                            }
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

        render(<App initialApartments={[apartment]} initialSource="api" />)

        await user.click(
            within(screen.getByTestId("apartment-column-905")).getByRole(
                "button",
                { name: /^edit$/i }
            )
        )
        await waitFor(() =>
            expect(screen.getByLabelText("Address")).toHaveFocus()
        )

        await user.type(screen.getByLabelText("Listing URL"), listingUrl)

        await user.click(
            within(screen.getByRole("dialog")).getByRole("button", {
                name: /^save changes$/i
            })
        )

        await waitFor(() => expect(submittedApartment).not.toBeNull())
        const savedApartment = submittedApartment as unknown as Apartment
        expect(savedApartment.listingUrl).toBe(listingUrl)
        expect(fetchSpy).toHaveBeenCalledWith(
            "/api/apartments/905",
            expect.objectContaining({
                method: "PATCH",
                body: expect.stringContaining(`"listingUrl":"${listingUrl}"`)
            })
        )
        expect(screen.getByText("StreetEasy · SE-39K")).toBeInTheDocument()
    })

    it("shows an error banner and clears it after a failed refresh retry", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )

        let refreshAttempts = 0
        const savedApartmentId = 901
        let savedApartment: Apartment | null = null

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

                if (url === "/api/apartments" && method === "POST") {
                    const body = JSON.parse(String(init?.body)) as Apartment
                    savedApartment = {
                        ...body,
                        id: savedApartmentId,
                        addressInput: body.addressInput,
                        addressNormalized: body.addressInput,
                        sourceName: "Test Source",
                        sourceListingId: `TEST-${savedApartmentId}`
                    }
                    return new Response(
                        JSON.stringify({ data: savedApartment }),
                        {
                            status: 200,
                            headers: {
                                "Content-Type": "application/json"
                            }
                        }
                    )
                }

                if (url === `/api/apartments/${savedApartmentId}/refresh`) {
                    const body = JSON.parse(String(init?.body)) as {
                        domains: string[]
                    }

                    if (
                        body.domains.length === 2 &&
                        body.domains.includes("geocode") &&
                        body.domains.includes("poi")
                    ) {
                        if (savedApartment == null) {
                            throw new Error(
                                "missing apartment for auto-enrichment"
                            )
                        }

                        savedApartment = {
                            ...savedApartment,
                            latitude: 40.71,
                            longitude: -73.98,
                            geocodedAt: "2026-05-02T10:00:00.000Z",
                            poiScoringRefreshedAt: "2026-05-02T10:01:00.000Z",
                            poiDisplayRefreshedAt: "2026-05-02T10:01:00.000Z",
                            poiRefreshedAt: "2026-05-02T10:01:00.000Z"
                        }

                        return new Response(
                            JSON.stringify({ data: savedApartment }),
                            {
                                status: 200,
                                headers: {
                                    "Content-Type": "application/json"
                                }
                            }
                        )
                    }

                    refreshAttempts += 1
                    if (refreshAttempts === 1) {
                        return new Response("{}", {
                            status: 500,
                            headers: {
                                "Content-Type": "application/json"
                            }
                        })
                    }

                    if (savedApartment == null) {
                        throw new Error("missing apartment for refresh retry")
                    }

                    savedApartment = {
                        ...savedApartment,
                        vendorRefreshedAt: "2026-05-02T10:00:00.000Z"
                    }

                    return new Response(
                        JSON.stringify({ data: savedApartment }),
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

        render(<App initialApartments={demoApartments} initialSource="api" />)

        const openButton = screen.getAllByRole("button", {
            name: /add apartment/i
        })[0]
        await user.click(openButton)

        await waitFor(() =>
            expect(screen.getByLabelText("Address")).toHaveFocus()
        )

        await user.keyboard("{Escape}")
        expect(openButton).toHaveFocus()

        await user.click(openButton)
        await user.type(screen.getByLabelText("Address"), "901 Test Ave")

        const drawer = screen.getByRole("dialog")
        await user.click(
            within(drawer).getByRole("button", { name: /^add apartment$/i })
        )

        await waitFor(() =>
            expect(
                screen.getByTestId("apartment-column-901")
            ).toBeInTheDocument()
        )

        await waitFor(() =>
            expect(fetchSpy).toHaveBeenCalledWith(
                "/api/apartments/901/refresh",
                expect.objectContaining({
                    method: "POST",
                    body: JSON.stringify({ domains: ["geocode", "poi"] })
                })
            )
        )

        await user.click(
            within(screen.getByTestId("apartment-column-901")).getByRole(
                "button",
                { name: /^refresh$/i }
            )
        )

        await waitFor(() =>
            expect(screen.getByRole("status")).toHaveTextContent(
                /failed to refresh 1 apartment/i
            )
        )

        await user.click(screen.getByRole("button", { name: /^retry$/i }))
        await waitFor(() =>
            expect(screen.queryByRole("status")).not.toBeInTheDocument()
        )
    })

    it("captures uncaught runtime errors and unhandled rejections as telemetry", async () => {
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

                if (url === "/api/telemetry" && method === "POST") {
                    return new Response(null, {
                        status: 204
                    })
                }

                throw new Error(`Unexpected fetch: ${method} ${url}`)
            })

        render(<App initialApartments={demoApartments} initialSource="demo" />)

        window.dispatchEvent(
            new ErrorEvent("error", {
                error: new Error("boom"),
                message: "boom"
            })
        )

        await waitFor(() =>
            expect(
                fetchSpy.mock.calls.some(
                    ([input]) =>
                        input === "/api/telemetry" ||
                        (input instanceof Request &&
                            input.url.endsWith("/api/telemetry"))
                )
            ).toBe(true)
        )

        const runtimeErrorCall = fetchSpy.mock.calls.find(([input]) => {
            const url =
                typeof input === "string"
                    ? input
                    : input instanceof URL
                      ? input.toString()
                      : input.url
            return url === "/api/telemetry"
        })

        expect(runtimeErrorCall).toBeDefined()
        const runtimeErrorBody = JSON.parse(
            String(runtimeErrorCall?.[1]?.body)
        ) as {
            event_name: string
            flow_name: string
            outcome: string
            context?: string
        }
        expect(runtimeErrorBody.event_name).toBe("runtime_error")
        expect(runtimeErrorBody.flow_name).toBe("runtime_error")
        expect(runtimeErrorBody.outcome).toBe("failure")
        expect(
            runtimeErrorBody.context
                ? (
                      JSON.parse(runtimeErrorBody.context) as {
                          active_flow?: string | null
                          failure_class?: string
                      }
                  ).failure_class
                : undefined
        ).toBe("Error")

        window.dispatchEvent(
            Object.assign(new Event("unhandledrejection"), {
                reason: new Error("later")
            })
        )

        await waitFor(() =>
            expect(
                fetchSpy.mock.calls.filter(([input]) => {
                    const url =
                        typeof input === "string"
                            ? input
                            : input instanceof URL
                              ? input.toString()
                              : input.url
                    return url === "/api/telemetry"
                }).length
            ).toBeGreaterThanOrEqual(2)
        )

        const rejectionBody = JSON.parse(
            String(
                fetchSpy.mock.calls.filter(([input]) => {
                    const url =
                        typeof input === "string"
                            ? input
                            : input instanceof URL
                              ? input.toString()
                              : input.url
                    return url === "/api/telemetry"
                })[1]?.[1]?.body
            )
        ) as {
            event_name: string
            flow_name: string
            outcome: string
        }
        expect(rejectionBody.event_name).toBe("runtime_error")
        expect(rejectionBody.flow_name).toBe("runtime_error")
        expect(rejectionBody.outcome).toBe("failure")
    })

    it("shows confidence and must-have state on the default board", () => {
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        expect(screen.getAllByText(/confidence/i).length).toBeGreaterThan(0)
        expect(
            screen.getAllByText("Matches must-haves").length
        ).toBeGreaterThan(0)
        expect(
            screen.getAllByText("Has unresolved must-haves").length
        ).toBeGreaterThan(0)
        expect(screen.getAllByText("Fails must-have").length).toBeGreaterThan(0)
    })

    it("shows single and batch refresh actions", () => {
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        expect(
            screen.getAllByRole("button", { name: /refresh selected/i }).length
        ).toBeGreaterThan(0)
        expect(
            screen.getAllByRole("button", { name: /^refresh$/i }).length
        ).toBeGreaterThan(0)
    })

    it("shows final decision confidence and stale context messaging when the selected radius changes", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        await user.click(screen.getAllByText("Preferences")[0])
        const radiusInput = screen.getAllByLabelText("POI radius (miles)")[0]
        await user.clear(radiusInput)
        await user.type(radiusInput, "2")
        await user.click(
            screen.getAllByRole("button", { name: /save preferences/i })[0]
        )
        await user.click(screen.getAllByText(/open context/i)[0])

        expect(screen.getAllByText("High confidence").length).toBeGreaterThan(0)
        expect(
            screen.getAllByText(/current preference: 2.0 mi/i).length
        ).toBeGreaterThan(0)
        expect(
            screen.getAllByText(/refresh to update/i).length
        ).toBeGreaterThan(0)
        expect(
            screen.getAllByText(/still based on the last.*mi refresh/i).length
        ).toBeGreaterThan(0)
    })

    it("clamps review adjustment to [-20, +20]", () => {
        const maxPositive = {
            layoutSpaceRating: 5,
            buildingCommonRating: 5,
            streetNoiseRating: 5,
            valueAfterSeeingRating: 5
        } as unknown as Apartment
        // 7*1 + 5*1 + 5*1 + 3*1 = 20 → clamped to 20
        expect(computeReviewAdjustment(maxPositive)).toBe(20)

        const maxNegative = {
            layoutSpaceRating: 1,
            buildingCommonRating: 1,
            streetNoiseRating: 1,
            valueAfterSeeingRating: 1
        } as unknown as Apartment
        // 7*(-1) + 5*(-1) + 5*(-1) + 3*(-1) = -20 → clamped to -20
        expect(computeReviewAdjustment(maxNegative)).toBe(-20)

        const noRatings = {
            layoutSpaceRating: 0,
            buildingCommonRating: 0,
            streetNoiseRating: 0,
            valueAfterSeeingRating: 0
        } as unknown as Apartment
        expect(computeReviewAdjustment(noRatings)).toBeNull()

        // Partial ratings within bounds
        const partial = {
            layoutSpaceRating: 4,
            buildingCommonRating: 3,
            streetNoiseRating: 2,
            valueAfterSeeingRating: 4
        } as unknown as Apartment
        // 7*0.5 + 5*0 + 5*(-0.5) + 3*0.5 = 3.5 + 0 - 2.5 + 1.5 = 2.5 → rounds to 3
        expect(computeReviewAdjustment(partial)).toBe(3)
    })
})
