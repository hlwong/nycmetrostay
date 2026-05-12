import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import {
    loadApartments,
    pollForCompletion,
    saveApartmentWithResult
} from "@/api/client"
import { generateRequestId } from "@/api/request-id"
import type { FaroInstance } from "@/observability/faro.config"
import type {
    Apartment,
    ApartmentCreateRequest,
    ApartmentUpdateRequest,
    BedroomFilter,
    SortFilter
} from "@/types"

const FILTER_STORAGE_KEY = "frontend-v2:workspace-filters"

// --- Hook state shape ---

export interface WorkspaceState {
    searchQuery: string
    bedrooms: BedroomFilter
    priceRange: [number, number]
    sort: SortFilter
    selectedAmenities: string[]
    selectedTransitFilters: string[]
    selectedExclusionFilters: string[]
    priceRangeBounds: [number, number]
}

export interface WorkspaceDerived {
    filteredApartments: Apartment[]
    visibleApartments: Apartment[]
    medianRent: number
}

export type HookStatus = "idle" | "loading" | "loaded"

// --- Utility functions ---

function normalizeText(value: string) {
    return value.trim().toLowerCase()
}

function sortApartments(data: Apartment[], sort: SortFilter): Apartment[] {
    const sorted = [...data]
    switch (sort) {
        case "final-score":
            return sorted.sort(
                (a, b) =>
                    (b.finalDecisionScore ?? b.searchFitScore ?? 0) -
                    (a.finalDecisionScore ?? a.searchFitScore ?? 0)
            )
        case "search-score":
            return sorted.sort(
                (a, b) => (b.searchFitScore ?? 0) - (a.searchFitScore ?? 0)
            )
        case "price-low":
            return sorted.sort((a, b) => a.rent - b.rent)
        case "price-high":
            return sorted.sort((a, b) => b.rent - a.rent)
    }
}

function getMedianRent(data: Apartment[]): number {
    const sorted = [...data].sort((a, b) => a.rent - b.rent)
    return sorted[Math.floor(sorted.length / 2)]?.rent ?? 0
}

function getPriceBounds(apartments: Apartment[]): [number, number] {
    if (apartments.length === 0) return [0, 10000] // wide catch-all default
    const rents = apartments
        .map(a => a.rent)
        .filter((r): r is number => r != null && Number.isFinite(r))
    if (rents.length === 0) return [0, 10000]
    const min = Math.floor(Math.min(...rents) / 100) * 100
    const max = Math.ceil(Math.max(...rents) / 100) * 100
    return [min, max] as [number, number]
}

function clampPriceRange(
    range: [number, number],
    bounds: [number, number]
): [number, number] {
    const lower = Math.min(Math.max(range[0], bounds[0]), bounds[1])
    const upper = Math.min(Math.max(range[1], bounds[0]), bounds[1])
    return (lower <= upper ? [lower, upper] : [upper, lower]) as [
        number,
        number
    ]
}

// --- Filter matchers ---

function matchesSearch(apartment: Apartment, query: string): boolean {
    const normalizedQuery = normalizeText(query)
    if (!normalizedQuery) return true
    return (
        apartment.addressInput.toLowerCase().includes(normalizedQuery) ||
        apartment.addressNormalized?.toLowerCase().includes(normalizedQuery) ||
        false
    )
}

function matchesBedrooms(apartment: Apartment, filter: BedroomFilter): boolean {
    const bedrooms = apartment.bedrooms
    switch (filter) {
        case "studio":
            return bedrooms === 0
        case "1br":
            return bedrooms === 1
        case "2br":
            return bedrooms >= 2
        default:
            return true
    }
}

function matchesAmenities(
    apartment: Apartment,
    selectedAmenities: string[]
): boolean {
    if (selectedAmenities.length === 0) return true
    return selectedAmenities.every(amenity => {
        switch (amenity) {
            case "Laundry":
                return apartment.laundry !== "none"
            case "Elevator":
                return apartment.elevator === "yes"
            case "Doorman":
                return apartment.doorman === "yes"
            case "Dishwasher":
                return apartment.dishwasher === "yes"
            default:
                return true // unknown filter → no-op
        }
    })
}

function matchesTransitFilters(
    apartment: Apartment,
    selectedTransitFilters: string[]
): boolean {
    if (selectedTransitFilters.length === 0) return true
    return selectedTransitFilters.every(filter => {
        switch (filter) {
            case "Under 10 min to subway":
                return (
                    apartment.computed?.nearestSubwayMinutes <= 10 ||
                    apartment.computed?.withinTenMinSubway === true
                )
            default:
                return true // unknown filter → no-op
        }
    })
}

function matchesExclusionFilters(
    apartment: Apartment,
    selectedExclusionFilters: string[]
): boolean {
    if (selectedExclusionFilters.length === 0) return true
    return selectedExclusionFilters.every(filter => {
        switch (filter) {
            case "Walk-ups":
                return apartment.doorman !== "yes"
            default:
                return true // unknown filter → no-op
        }
    })
}

// --- localStorage persistence ---

type SavedWorkspaceFilters = {
    searchQuery: string
    bedrooms: BedroomFilter
    priceRange: [number, number]
    sort: SortFilter
    selectedAmenities: string[]
    selectedTransitFilters: string[]
    selectedExclusionFilters: string[]
}

function readSavedWorkspaceFilters(
    defaultPriceRange: [number, number]
): SavedWorkspaceFilters {
    if (typeof window === "undefined") {
        return {
            searchQuery: "",
            bedrooms: "all",
            priceRange: defaultPriceRange,
            sort: "final-score",
            selectedAmenities: [],
            selectedTransitFilters: [],
            selectedExclusionFilters: []
        }
    }

    try {
        const raw = window.localStorage.getItem(FILTER_STORAGE_KEY)
        if (!raw) throw new Error("missing workspace filters")

        const parsed = JSON.parse(raw) as Partial<SavedWorkspaceFilters>
        return {
            searchQuery:
                typeof parsed.searchQuery === "string"
                    ? parsed.searchQuery
                    : "",
            bedrooms: ["all", "studio", "1br", "2br"].includes(
                parsed.bedrooms ?? ""
            )
                ? (parsed.bedrooms as BedroomFilter)
                : "all",
            priceRange:
                Array.isArray(parsed.priceRange) &&
                parsed.priceRange.length === 2
                    ? clampPriceRange(
                          [
                              Number(parsed.priceRange[0]),
                              Number(parsed.priceRange[1])
                          ] as [number, number],
                          defaultPriceRange
                      )
                    : defaultPriceRange,
            sort: [
                "final-score",
                "search-score",
                "price-low",
                "price-high"
            ].includes(parsed.sort ?? "")
                ? (parsed.sort as SortFilter)
                : "final-score",
            selectedAmenities: Array.isArray(parsed.selectedAmenities)
                ? parsed.selectedAmenities
                : [],
            selectedTransitFilters: Array.isArray(parsed.selectedTransitFilters)
                ? parsed.selectedTransitFilters
                : [],
            selectedExclusionFilters: Array.isArray(
                parsed.selectedExclusionFilters
            )
                ? parsed.selectedExclusionFilters
                : []
        }
    } catch {
        return {
            searchQuery: "",
            bedrooms: "all",
            priceRange: defaultPriceRange,
            sort: "final-score",
            selectedAmenities: [],
            selectedTransitFilters: [],
            selectedExclusionFilters: []
        }
    }
}

function saveWorkspaceFilters(filters: SavedWorkspaceFilters) {
    if (typeof window === "undefined") return
    window.localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(filters))
}

// --- Main hook ---

export function useWorkspaceFilters(
    allApartments?: Apartment[],
    faro?: FaroInstance
) {
    const fallbackData: Apartment[] = allApartments ?? []

    // Internal apartment CRUD state (moved from App.tsx useState)
    const [apartments, setApartments] = useState<Apartment[]>(
        fallbackData.length > 0 ? fallbackData : []
    )

    const priceRangeBounds = useMemo(
        () => getPriceBounds(apartments),
        [apartments]
    )

    const savedFilters = useMemo(
        () => readSavedWorkspaceFilters(priceRangeBounds),
        [priceRangeBounds]
    )

    // Filter state
    const [searchQuery, setSearchQuery] = useState(savedFilters.searchQuery)
    const [bedrooms, setBedrooms] = useState<BedroomFilter>(
        savedFilters.bedrooms
    )
    const [sort, setSort] = useState<SortFilter>(savedFilters.sort)
    const [priceRange, setPriceRange] = useState<[number, number]>(
        savedFilters.priceRange
    )
    const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
        savedFilters.selectedAmenities
    )
    const [selectedTransitFilters, setSelectedTransitFilters] = useState<
        string[]
    >(savedFilters.selectedTransitFilters)
    const [selectedExclusionFilters, setSelectedExclusionFilters] = useState<
        string[]
    >(savedFilters.selectedExclusionFilters)

    // Lifecycle state (idle → loading → loaded + optional error)
    const [status, setStatus] = useState<HookStatus>("loading")
    const [error, setError] = useState<string>()

    // API loading — attempt real data on mount, fall back to provided mock data
    // biome-ignore lint/correctness/useExhaustiveDependencies: mount-only effect
    useEffect(() => {
        let cancelled = false

        loadApartments()
            .then(result => {
                if (cancelled) return
                if (result.source === "api") {
                    setApartments(result.apartments)
                } else {
                    // API returned demo data — use provided fallback
                    faro?.api.pushEvent("flow_event", {
                        event_name: "apartment_load_fallback",
                        flow_name: "fallback_demo",
                        outcome: "fallback",
                        context: "Loaded apartments from demo data",
                        request_id: result.requestId
                    })
                    if (apartments.length === 0 && allApartments?.length) {
                        setApartments(allApartments)
                    }
                }
                setStatus("loaded")
            })
            .catch(() => {
                if (cancelled) return
                // Network unreachable — keep whichever data we already have
                if (apartments.length === 0 && allApartments?.length) {
                    setApartments(allApartments)
                } else if (apartments.length === 0) {
                    setError("Failed to load apartments.")
                }
                faro?.api.pushEvent("flow_event", {
                    event_name: "apartment_load_failed",
                    flow_name: "apartment_load",
                    outcome: "failure",
                    context: "Network unreachable — using cached data",
                    request_id: generateRequestId()
                })
                setStatus("loaded")
            })

        return () => {
            cancelled = true
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    // Return empty arrays during idle/loading; real data only in loaded state
    const filteredApartments = useMemo(() => {
        if (status === "idle" || status === "loading") return [] as Apartment[]
        const source =
            status === "loaded" || apartments.length > 0 ? apartments : []
        return source.filter(
            apartment =>
                matchesSearch(apartment, searchQuery) &&
                matchesBedrooms(apartment, bedrooms) &&
                (apartment.rent === 0 ||
                    (apartment.rent >= priceRange[0] &&
                        apartment.rent <= priceRange[1])) &&
                matchesAmenities(apartment, selectedAmenities) &&
                matchesTransitFilters(apartment, selectedTransitFilters) &&
                matchesExclusionFilters(apartment, selectedExclusionFilters)
        )
    }, [
        apartments,
        bedrooms,
        priceRange,
        searchQuery,
        selectedAmenities,
        selectedExclusionFilters,
        selectedTransitFilters,
        status
    ])

    const visibleApartments = useMemo(
        () => sortApartments(filteredApartments, sort),
        [filteredApartments, sort]
    )

    const medianRent = getMedianRent(filteredApartments)

    // Snapshot ref for rollback on save failure
    const apartmentsSnapshotRef = useRef<Apartment[]>([])

    // Background-poll: wait for geo data to populate, then refresh list + notify
    const pollForGeoData = useCallback((apartmentId: number) => {
        const requestId = generateRequestId()
        const loadingId = toast.loading("Refreshing location data…")
        pollForCompletion(apartmentId, requestId, 120000).then(pollResult => {
            toast.dismiss(loadingId)
            if (pollResult.status === "completed") {
                loadApartments().then(reload => {
                    if (reload.source === "api") {
                        setApartments(reload.apartments)
                    }
                })
                toast.success("Location data loaded")
            } else if (pollResult.status === "failed") {
                toast.error("Could not load location data")
            } else if (pollResult.status === "timeout") {
                toast.warning(
                    "Location data still loading — will update when ready"
                )
            }
        })
    }, [])

    // Mutation actions (moved from App.tsx)
    // isNew-aware with optimistic rollback — calls API, reverts on failure
    const saveApartmentAction = useCallback(
        async (
            input: (ApartmentCreateRequest | ApartmentUpdateRequest) & {
                id?: number
            }
        ): Promise<{ success: boolean; error?: string }> => {
            // Snapshot current state for rollback
            apartmentsSnapshotRef.current = apartments
            const isNew = !input.id

            // Optimistic update
            const tempId = -Date.now() // stable temp ID for cleanup
            setApartments(current => {
                if (input.id) {
                    return current.map(item =>
                        item.id === input.id
                            ? ({ ...item, ...input } as Apartment)
                            : item
                    )
                }
                const optimistic: Apartment = {
                    ...input,
                    id: tempId
                } as Apartment
                return [optimistic, ...current]
            })

            try {
                const apiBody: ApartmentCreateRequest | ApartmentUpdateRequest =
                    {
                        addressInput: input.addressInput,
                        listingUrl: input.listingUrl ?? "",
                        rent: input.rent,
                        bedrooms: input.bedrooms,
                        bathrooms: input.bathrooms,
                        squareFeet: input.squareFeet,
                        elevator: input.elevator,
                        laundry: input.laundry,
                        doorman: input.doorman,
                        liveInSuper: input.liveInSuper,
                        dishwasher: input.dishwasher,
                        workflowStatus: input.workflowStatus,
                        positiveTags: input.positiveTags,
                        warningTags: input.warningTags,
                        shortNote: input.shortNote,
                        detailedNote: input.detailedNote,
                        sourceName: (input as ApartmentUpdateRequest)
                            .sourceName,
                        sourceListingId: (input as ApartmentUpdateRequest)
                            .sourceListingId
                    }
                const result = await saveApartmentWithResult(
                    apiBody,
                    isNew,
                    input.id
                )

                if (result.source === "api") {
                    setApartments(current => {
                        const serverApt = result.apartment
                        if (isNew) {
                            pollForGeoData(serverApt.id)
                            return [
                                serverApt,
                                ...current.filter(a => a.id !== tempId)
                            ]
                        }
                        return current.map(item => {
                            if (item.id !== serverApt.id) return item
                            if (
                                serverApt.latitude === 0 &&
                                serverApt.longitude === 0
                            ) {
                                pollForGeoData(serverApt.id)
                            }
                            return serverApt
                        })
                    })
                    return { success: true }
                }

                // API returned demo data (backend unreachable) — keep optimistic update
                faro?.api.pushEvent("flow_event", {
                    event_name: "apartment_save_fallback",
                    flow_name: "apartment_save",
                    outcome: "fallback",
                    context: isNew
                        ? "Create fell back to demo"
                        : "Update fell back to demo",
                    request_id: result.requestId
                })
                return { success: true }
            } catch (err) {
                // Rollback on failure — revert to snapshot
                const message =
                    err instanceof Error ? err.message : "Save failed"
                setApartments(apartmentsSnapshotRef.current)
                faro?.api.pushEvent("flow_event", {
                    event_name: "apartment_save_failed",
                    flow_name: "apartment_save",
                    outcome: "failure",
                    context: message,
                    request_id: generateRequestId()
                })
                return { success: false, error: message }
            }
        },
        [apartments, pollForGeoData, faro]
    )

    const openAddApartment = useCallback(() => {
        /* dispatched via App.tsx */
    }, [])
    const openEditApartment = useCallback(() => {
        /* dispatched via App.tsx */
    }, [])

    const clearError = useCallback(() => {
        setError(undefined)
    }, [])

    return {
        // Lifecycle state (idle | loading | loaded + optional error)
        status,
        error,

        // Internal CRUD state (exposed for App.tsx to pass to child components)
        apartments,

        // State values (for passing to components)
        state: {
            searchQuery,
            bedrooms,
            priceRange,
            sort,
            selectedAmenities,
            selectedTransitFilters,
            selectedExclusionFilters,
            priceRangeBounds
        },
        // Derived computations
        derived: {
            filteredApartments,
            visibleApartments,
            medianRent
        },
        // Actions (dispatch-style) — includes both filter and CRUD actions
        actions: {
            setSearchQuery,
            setBedrooms,
            setSort,
            setPriceRange,
            setSelectedAmenities,
            setSelectedTransitFilters,
            setSelectedExclusionFilters,
            saveApartment: saveApartmentAction,
            openAddApartment,
            openEditApartment,
            clearError,
            saveFilters: () =>
                saveWorkspaceFilters({
                    searchQuery,
                    bedrooms,
                    priceRange,
                    sort,
                    selectedAmenities,
                    selectedTransitFilters,
                    selectedExclusionFilters
                }),
            refresh: () => {
                loadApartments().then(result => {
                    if (result.source === "api") {
                        setApartments(result.apartments)
                    }
                })
            }
        }
    } as const
}

export type { SavedWorkspaceFilters }
