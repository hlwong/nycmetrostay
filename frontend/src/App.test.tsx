import {
    cleanup,
    render,
    screen,
    waitFor,
    within
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import App from "./App"
import { defaultPreferences } from "./api"
import { Card, CardContent } from "./components/ui/card"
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
        onOpenDrawer
    }: {
        apartments: Apartment[]
        onOpenDrawer: (
            mode: "add" | "edit" | "review",
            apartmentId?: number
        ) => void
    }) {
        const firstApartment = apartments[0] ?? null

        return (
            <section
                className="flex flex-col gap-4 p-4"
                aria-label="Interactive map view"
            >
                <Card className="p-4">
                    <CardContent className="flex flex-col gap-2 p-0">
                        <p className="eyebrow">Map source</p>
                        <strong>Cached browser snapshot</strong>
                    </CardContent>
                </Card>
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

function jsonResponse(data: unknown, status = 200): Response {
    return new Response(JSON.stringify({ data }), {
        status,
        headers: {
            "Content-Type": "application/json"
        }
    })
}

function getRequestUrl(input: string | URL | Request): string {
    return typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url
}

function getResultsRegion(): HTMLElement {
    return screen.getByRole("region", { name: /apartment results/i })
}

function getPropertySheet(): HTMLElement {
    const heading = screen.getByRole("heading", {
        name: /145 bergen st, brooklyn, ny/i,
        level: 2
    })
    const propertySheet = heading.closest("aside")
    if (propertySheet == null) {
        throw new Error("Property sheet not found")
    }
    return propertySheet
}

async function openQuickAdd(user: ReturnType<typeof userEvent.setup>) {
    const quickAddButton = screen.getByRole("button", { name: /quick add/i })
    await user.click(quickAddButton)
    await waitFor(() =>
        expect(screen.getByLabelText(/quick add address/i)).toHaveFocus()
    )
}

describe("comparison workbench", () => {
    it("uses the default sort order and hides rejected apartments by default", () => {
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        const resultsText = getResultsRegion().textContent ?? ""

        expect(resultsText).toContain("145 Bergen St, Brooklyn, NY")
        expect(resultsText).toContain("22 India St, Brooklyn, NY")
        expect(resultsText).toContain("310 Malcolm X Blvd, Brooklyn, NY")
        expect(resultsText.indexOf("145 Bergen St, Brooklyn, NY")).toBeLessThan(
            resultsText.indexOf("22 India St, Brooklyn, NY")
        )
        expect(resultsText.indexOf("22 India St, Brooklyn, NY")).toBeLessThan(
            resultsText.indexOf("310 Malcolm X Blvd, Brooklyn, NY")
        )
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
        const user = userEvent.setup()
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        const editButton = within(getPropertySheet()).getByRole("button", {
            name: /edit details/i
        })
        await user.click(editButton)

        await waitFor(() =>
            expect(screen.getByLabelText("Address")).toHaveFocus()
        )

        const drawer = screen.getByRole("dialog")
        for (let index = 0; index < 20; index += 1) {
            await user.tab()
            expect(drawer.contains(document.activeElement)).toBe(true)
        }

        await user.keyboard("{Escape}")
        expect(editButton).toHaveFocus()
    })

    it("shows live backend provenance in the drawer", async () => {
        const user = userEvent.setup()

        vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
            const url = getRequestUrl(input)
            const method = init?.method ?? "GET"

            if (url === "/api/apartments" && method === "GET") {
                return jsonResponse(demoApartments)
            }

            if (url === "/api/preferences" && method === "GET") {
                return jsonResponse(defaultPreferences)
            }

            throw new Error(`Unexpected fetch: ${method} ${url}`)
        })

        render(<App />)

        await waitFor(() =>
            expect(
                screen.getByRole("button", { name: /edit details/i })
            ).toBeInTheDocument()
        )

        await user.click(screen.getByRole("button", { name: /edit details/i }))

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/live backend data/i)
        expect(drawer).toHaveTextContent(/opened from board tab/i)
        expect(
            within(drawer).queryByRole("button", {
                name: /refresh map data/i
            })
        ).not.toBeInTheDocument()
    })

    it("shows demo fallback provenance in the drawer", async () => {
        const user = userEvent.setup()
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        await user.click(
            within(getPropertySheet()).getByRole("button", {
                name: /edit details/i
            })
        )

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/demo fallback/i)
        expect(drawer).toHaveTextContent(/opened from board tab/i)
    })

    it("shows inferred source identity for recognized listing URLs", async () => {
        const user = userEvent.setup()
        const listingUrl =
            "https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k?featured=1"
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
        expect(
            screen.getByRole("heading", {
                name: /450 west 42nd st, new york, ny/i,
                level: 2
            })
        ).toBeInTheDocument()

        await user.click(screen.getByRole("button", { name: /edit details/i }))

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/listing source/i)
        expect(drawer).toHaveTextContent(/streeteasy · se-39k/i)
    })

    it("shows manual source entry for an unrecognized listing URL", async () => {
        const user = userEvent.setup()
        const manualApartment: Apartment = {
            ...demoApartments[0],
            id: 903,
            addressInput: "123 Example St, Brooklyn, NY",
            addressNormalized: "123 Example St, Brooklyn, NY",
            listingUrl: "https://example.com/listing/123",
            sourceName: "",
            sourceListingId: ""
        }

        render(
            <App initialApartments={[manualApartment]} initialSource="api" />
        )

        expect(screen.getByText("Manual entry")).toBeInTheDocument()

        await user.click(screen.getByRole("button", { name: /edit details/i }))

        const drawer = screen.getByRole("dialog")
        expect(drawer).toHaveTextContent(/listing source/i)
        expect(drawer).toHaveTextContent(/manual entry/i)
    })

    it("auto-enriches newly created apartments and invalidates the map cache", async () => {
        const user = userEvent.setup()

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
            geocodedAt: "2026-05-03T01:00:00.000Z",
            poiScoringRefreshedAt: "2026-05-03T01:01:00.000Z",
            poiDisplayRefreshedAt: "2026-05-03T01:01:00.000Z",
            poiRefreshedAt: "2026-05-03T01:01:00.000Z"
        }

        const fetchSpy = vi
            .spyOn(global, "fetch")
            .mockImplementation(async (input, init) => {
                const url = getRequestUrl(input)
                const method = init?.method ?? "GET"

                if (url === "/api/preferences" && method === "GET") {
                    return jsonResponse(defaultPreferences)
                }

                if (url === "/api/apartments" && method === "POST") {
                    return jsonResponse(createdApartment, 201)
                }

                if (
                    url === "/api/apartments/901/refresh" &&
                    method === "POST"
                ) {
                    const body = JSON.parse(String(init?.body)) as {
                        domains: string[]
                    }
                    expect(body.domains).toEqual(["geocode", "poi"])
                    return jsonResponse(enrichedApartment)
                }

                throw new Error(`Unexpected fetch: ${method} ${url}`)
            })

        render(<App initialApartments={demoApartments} initialSource="api" />)

        await openQuickAdd(user)
        await user.type(
            screen.getByLabelText(/quick add address/i),
            "901 Auto Enrich Ave, Brooklyn, NY"
        )
        await user.click(
            screen.getByRole("button", { name: /^add apartment$/i })
        )

        await waitFor(() =>
            expect(
                screen.getByRole("heading", {
                    name: /901 auto enrich ave, brooklyn, ny/i,
                    level: 2
                })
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
        await waitFor(() =>
            expect(idbKeyvalMock.del).toHaveBeenCalledWith(
                "nycmetrostay.frontend.map-data.snapshot"
            )
        )
    })

    it("submits the listing url when adding a new apartment", async () => {
        const user = userEvent.setup()
        const listingUrl =
            "https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k?featured=1"

        let submittedApartment: Apartment | null = null

        const fetchSpy = vi
            .spyOn(global, "fetch")
            .mockImplementation(async (input, init) => {
                const url = getRequestUrl(input)
                const method = init?.method ?? "GET"

                if (url === "/api/preferences" && method === "GET") {
                    return jsonResponse(defaultPreferences)
                }

                if (url === "/api/apartments" && method === "POST") {
                    submittedApartment = JSON.parse(
                        String(init?.body)
                    ) as Apartment
                    return jsonResponse(
                        {
                            ...submittedApartment,
                            id: 904,
                            sourceName: "StreetEasy",
                            sourceListingId: "SE-39K"
                        },
                        201
                    )
                }

                if (
                    url === "/api/apartments/904/refresh" &&
                    method === "POST"
                ) {
                    return jsonResponse({
                        ...submittedApartment,
                        id: 904,
                        sourceName: "StreetEasy",
                        sourceListingId: "SE-39K",
                        latitude: 40.753,
                        longitude: -73.995,
                        geocodedAt: "2026-05-03T01:02:00.000Z",
                        poiScoringRefreshedAt: "2026-05-03T01:03:00.000Z",
                        poiDisplayRefreshedAt: "2026-05-03T01:03:00.000Z",
                        poiRefreshedAt: "2026-05-03T01:03:00.000Z"
                    })
                }

                throw new Error(`Unexpected fetch: ${method} ${url}`)
            })

        render(<App initialApartments={demoApartments} initialSource="api" />)

        await openQuickAdd(user)
        await user.type(
            screen.getByLabelText(/quick add address/i),
            "904 Test Ave"
        )
        await user.type(
            screen.getByLabelText(/quick add listing url/i),
            listingUrl
        )
        await user.click(
            screen.getByRole("button", { name: /^add apartment$/i })
        )

        await waitFor(() => expect(submittedApartment).not.toBeNull())
        if (submittedApartment == null) {
            throw new Error("expected submitted apartment to be captured")
        }
        const savedApartment: Apartment = submittedApartment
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
        const user = userEvent.setup()
        const listingUrl =
            "https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k?featured=1"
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
                const url = getRequestUrl(input)
                const method = init?.method ?? "GET"

                if (url === "/api/preferences" && method === "GET") {
                    return jsonResponse(defaultPreferences)
                }

                if (url === "/api/apartments/905" && method === "PATCH") {
                    submittedApartment = JSON.parse(
                        String(init?.body)
                    ) as Apartment
                    return jsonResponse({
                        ...submittedApartment,
                        sourceName: "StreetEasy",
                        sourceListingId: "SE-39K"
                    })
                }

                throw new Error(`Unexpected fetch: ${method} ${url}`)
            })

        render(<App initialApartments={[apartment]} initialSource="api" />)

        await user.click(screen.getByRole("button", { name: /edit details/i }))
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
        if (submittedApartment == null) {
            throw new Error("expected submitted apartment to be captured")
        }
        const savedApartment: Apartment = submittedApartment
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
        const user = userEvent.setup()

        let refreshAttempts = 0
        const savedApartmentId = 901
        let savedApartment: Apartment | null = null

        vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
            const url = getRequestUrl(input)
            const method = init?.method ?? "GET"

            if (url === "/api/preferences" && method === "GET") {
                return jsonResponse(defaultPreferences)
            }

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
                return jsonResponse(savedApartment, 201)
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
                        throw new Error("missing apartment for auto-enrichment")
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

                    return jsonResponse(savedApartment)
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

                return jsonResponse(savedApartment)
            }

            throw new Error(`Unexpected fetch: ${method} ${url}`)
        })

        render(<App initialApartments={demoApartments} initialSource="api" />)

        await openQuickAdd(user)
        await user.type(
            screen.getByLabelText(/quick add address/i),
            "901 Test Ave"
        )
        await user.click(
            screen.getByRole("button", { name: /^add apartment$/i })
        )

        await waitFor(() =>
            expect(
                screen.getByRole("heading", {
                    name: /901 test ave/i,
                    level: 2
                })
            ).toBeInTheDocument()
        )

        await user.click(
            screen.getByRole("button", { name: /^refresh apartment$/i })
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
                const url = getRequestUrl(input)
                const method = init?.method ?? "GET"

                if (url === "/api/preferences" && method === "GET") {
                    return jsonResponse(defaultPreferences)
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
                fetchSpy.mock.calls.some(([input]) => {
                    const url = getRequestUrl(input as string | URL | Request)
                    return url === "/api/telemetry"
                })
            ).toBe(true)
        )

        const runtimeErrorCall = fetchSpy.mock.calls.find(([input]) => {
            const url = getRequestUrl(input as string | URL | Request)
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
                    const url = getRequestUrl(input as string | URL | Request)
                    return url === "/api/telemetry"
                }).length
            ).toBeGreaterThanOrEqual(2)
        )
    })

    it("keeps the review adjustment clamp behavior intact", () => {
        expect(computeReviewAdjustment(demoApartments[0])).toBeGreaterThan(0)
        expect(
            computeReviewAdjustment({
                ...demoApartments[0],
                layoutSpaceRating: 5,
                buildingCommonRating: 5,
                streetNoiseRating: 5,
                valueAfterSeeingRating: 5
            })
        ).toBeLessThanOrEqual(20)
        expect(
            computeReviewAdjustment({
                ...demoApartments[0],
                layoutSpaceRating: 1,
                buildingCommonRating: 1,
                streetNoiseRating: 1,
                valueAfterSeeingRating: 1
            })
        ).toBeGreaterThanOrEqual(-20)
    })
})
