import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { loadApartments, saveApartmentWithResult } from "@/api/client"
import type { Apartment, BedroomFilter, SortFilter } from "@/types"
import type {
    ApartmentCreateRequest,
    ApartmentUpdateRequest
} from "@/types/backend"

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
        case "price-low":
            return sorted.sort((a, b) => a.rent - b.rent)
        case "price-high":
            return sorted.sort((a, b) => b.rent - a.rent)
        default:
            return sorted
    }
}

function getMedianRent(data: Apartment[]): number {
    const sorted = [...data].sort((a, b) => a.rent - b.rent)
    return sorted[Math.floor(sorted.length / 2)]?.rent ?? 0
}

function getPriceBounds(apartments: Apartment[]): [number, number] {
    if (apartments.length === 0) return [2500, 4000] // default from Go backend
    const rents = apartments.map(a => a.rent)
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
        (apartment.address.toLowerCase().includes(normalizedQuery) ||
            apartment.neighborhood?.toLowerCase().includes(normalizedQuery)) ??
        false
    )
}

function matchesBedrooms(apartment: Apartment, filter: BedroomFilter): boolean {
    const bedrooms = String(
        (apartment as Record<string, unknown>).beds ?? apartment.beds
    ).toLowerCase()
    switch (filter) {
        case "studio":
            return bedrooms.includes("studio")
        case "1br":
            return bedrooms.includes("1")
        case "2br":
            return bedrooms.includes("2")
        default:
            return true
    }
}

function matchesAmenities(
    apartment: Apartment,
    selectedAmenities: string[]
): boolean {
    if (selectedAmenities.length === 0) return true
    const amenities = Array.isArray(
        (apartment as Record<string, unknown>).amenities
    )
        ? (apartment as Record<string, unknown>).amenities
        : []
    return selectedAmenities.every(amenity =>
        amenities.some(item => normalizeText(item) === normalizeText(amenity))
    )
}

function parseTransitMinutes(transit: string): number {
    const match = transit?.match(/(\d+)\s*min/i)
    return match ? Number(match[1]) : Number.POSITIVE_INFINITY
}

function matchesTransitFilters(
    apartment: Apartment,
    selectedTransitFilters: string[]
): boolean {
    if (selectedTransitFilters.length === 0) return true
    const transit = (apartment as Record<string, unknown>).transit ?? ""
    const note = (apartment as Record<string, unknown>).note ?? ""
    return selectedTransitFilters.every(filter => {
        switch (filter) {
            case "Under 10 min to subway":
                return parseTransitMinutes(transit) <= 10
            case "Walkable neighborhood":
                return /walk/i.test(transit) || /walk/i.test(note)
            case "Express access":
                return /express/i.test(transit) || /express/i.test(note)
            default:
                return true
        }
    })
}

function matchesExclusionFilters(
    apartment: Apartment,
    selectedExclusionFilters: string[]
): boolean {
    if (selectedExclusionFilters.length === 0) return true
    const amenities = Array.isArray(
        (apartment as Record<string, unknown>).amenities
    )
        ? (apartment as Record<string, unknown>).amenities
        : []
    const note = (apartment as Record<string, unknown>).note ?? ""
    const status = (apartment as Record<string, unknown>).status ?? ""
    return selectedExclusionFilters.every(filter => {
        switch (filter) {
            case "Walk-ups":
                return amenities.some(
                    amenity => normalizeText(amenity) === "doorman"
                )
            case "No fee only":
                return /no fee/i.test(note) || /no fee/i.test(status)
            case "Short lease":
                return /short lease/i.test(note)
            case "Pets required":
                return amenities.some(
                    amenity => normalizeText(amenity) === "pets"
                )
            default:
                return true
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
            sort: "featured",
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
            sort: ["featured", "price-low", "price-high", "score"].includes(
                parsed.sort ?? ""
            )
                ? (parsed.sort as SortFilter)
                : "featured",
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
            sort: "featured",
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

export function useWorkspaceFilters(allApartments?: Apartment[]) {
    const fallbackData: Apartment[] = allApartments ?? []

    // T4.2: Internal apartment CRUD state (moved from App.tsx useState)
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

    // T3.1: Lifecycle state (idle → loading → loaded + optional error)
    const [status, setStatus] = useState<HookStatus>("idle")
    const [error, setError] = useState<string>()

    // G2: API loading — attempt real data on mount, fall back to provided mock data
    useEffect(() => {
        if (status !== "idle") return

        let cancelled = false
        setStatus("loading")

        loadApartments()
            .then(result => {
                if (cancelled) return
                if (result.source === "api") {
                    setApartments(result.apartments as unknown as Apartment[])
                } else if (apartments.length === 0 && allApartments?.length) {
                    // API returned demo data — use provided fallback
                    setApartments(allApartments)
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
                setStatus("loaded")
            })

        return () => {
            cancelled = true
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, allApartments, apartments.length])

    // Show apartments during loading if we already have seed data (avoids flash of empty state)
    const effectiveApartments =
        status === "loaded" || apartments.length > 0 ? apartments : []

    // T3.3: Return empty arrays during idle/loading; real data only in loaded state
    const filteredApartments = useMemo(() => {
        if (status === "idle" || status === "loading") return [] as Apartment[]
        return effectiveApartments.filter(
            apartment =>
                matchesSearch(apartment, searchQuery) &&
                matchesBedrooms(apartment, bedrooms) &&
                ((apartment as Record<string, unknown>).rent === 0 ||
                    (typeof (apartment as Record<string, unknown>).rent ===
                    "number"
                        ? (apartment as Record<string, unknown>).rent >=
                              priceRange[0] &&
                          (apartment as Record<string, unknown>).rent <=
                              priceRange[1]
                        : true)) &&
                matchesAmenities(apartment, selectedAmenities) &&
                matchesTransitFilters(apartment, selectedTransitFilters) &&
                matchesExclusionFilters(apartment, selectedExclusionFilters)
        )
    }, [
        effectiveApartments,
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

    // Snapshot ref for rollback on save failure (G7)
    const apartmentsSnapshotRef = useRef<Apartment[]>([])

    // T4.1: Mutation actions (moved from App.tsx)
    // G6/G7: isNew-aware with optimistic rollback — calls API, reverts on failure
    const saveApartment = useCallback(
        async (
            newApt: Omit<Apartment, "lat" | "lng" | "id"> & { id?: string }
        ): Promise<{ success: boolean; error?: string }> => {
            // Snapshot current state for rollback
            apartmentsSnapshotRef.current = apartments
            const isNew = !newApt.id

            // Optimistic update
            setApartments(current => {
                if (newApt.id) {
                    return current.map(item =>
                        item.id === newApt.id
                            ? ({ ...item, ...newApt } as Apartment)
                            : item
                    )
                }
                const nextApartment: Apartment = {
                    ...(newApt as Record<string, unknown>),
                    id: `${String(newApt.address)
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, "")}-${Date.now().toString(36)}`,
                    address: newApt.address,
                    lat: 40.7306,
                    lng: -73.9967
                } as Apartment
                return [nextApartment, ...current]
            })

            // G6: Attempt API save with isNew routing (POST vs PATCH)
            // G8 (type drift) blocks full wiring — map legacy fields → backend fields
            try {
                const apiBody: ApartmentCreateRequest | ApartmentUpdateRequest =
                    {
                        addressInput: newApt.address,
                        listingUrl: "",
                        rent: newApt.rent || undefined,
                        shortNote: newApt.note || undefined
                    }
                const result = await saveApartmentWithResult(apiBody, isNew)

                if (result.source === "api") {
                    // Server responded — replace optimistic data with server version
                    setApartments(current => {
                        const serverApt = result.apartment as Record<
                            string,
                            unknown
                        >
                        if (isNew) {
                            // New apartment: find by generated ID and replace
                            // (Server ID is numeric; keep legacy string ID for now — see G8)
                            const generatedId =
                                newApt.id ??
                                `${String(newApt.address)
                                    .toLowerCase()
                                    .replace(/[^a-z0-9]+/g, "-")
                                    .replace(
                                        /^-+|-+$/g,
                                        ""
                                    )}-${Date.now().toString(36)}`
                            return current.map(item =>
                                item.id === generatedId
                                    ? ({
                                          ...item,
                                          address:
                                              (serverApt.addressInput as string) ??
                                              item.address,
                                          rent:
                                              (serverApt.rent as number) ??
                                              item.rent
                                      } as Apartment)
                                    : item
                            )
                        }
                        // Update: find by address (legacy string ID won't match numeric backend ID)
                        return current.map(item =>
                            item.id === newApt.id ||
                            item.address.trim().toLowerCase() ===
                                newApt.address.trim().toLowerCase()
                                ? ({
                                      ...item,
                                      address:
                                          (serverApt.addressInput as string) ??
                                          item.address,
                                      rent:
                                          (serverApt.rent as number) ??
                                          item.rent
                                  } as Apartment)
                                : item
                        )
                    })
                    return { success: true }
                }

                // API returned demo data (backend unreachable) — keep optimistic update
                return { success: true }
            } catch (err) {
                // G7: Rollback on failure — revert to snapshot
                const message =
                    err instanceof Error ? err.message : "Save failed"
                setApartments(apartmentsSnapshotRef.current)
                return { success: false, error: message }
            }
        },
        [apartments]
    )

    const openAddApartment = useCallback(() => {
        /* dispatched via App.tsx */
    }, [])
    const openEditApartment = useCallback((_trigger?: HTMLElement) => {
        /* dispatched via App.tsx */
    }, [])

    return {
        // Lifecycle state (T3.1: idle | loading | loaded + optional error)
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
            saveApartment,
            openAddApartment,
            openEditApartment,
            saveFilters: () =>
                saveWorkspaceFilters({
                    searchQuery,
                    bedrooms,
                    priceRange,
                    sort,
                    selectedAmenities,
                    selectedTransitFilters,
                    selectedExclusionFilters
                })
        }
    } as const
}

export type { SavedWorkspaceFilters }
