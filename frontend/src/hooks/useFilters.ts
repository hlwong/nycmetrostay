import { useMemo, useState } from "react"
import type { Apartment, FiltersState, RefreshDomain } from "../types"
import type { SortDimension } from "../workbench"
import { filterApartments, getSortComparator } from "../workbench"
import { defaultFilters } from "../data"

export interface UseFiltersReturn {
    filters: FiltersState
    sortDimension: SortDimension
    setSortDimension: (dimension: SortDimension) => void
    selectedIds: number[]
    refreshDomains: RefreshDomain[]
    setRefreshDomains: (domains: RefreshDomain[]) => void
    sortedAndFilteredApartments: Apartment[]
    selectedVisibleIds: number[]
    selectedCount: number
    updateFilter: <K extends keyof FiltersState>(
        key: K,
        value: FiltersState[K]
    ) => void
    toggleRefreshDomain: (domain: RefreshDomain) => void
    toggleSelectedApartment: (apartmentId: number) => void
    toggleSelectVisible: () => void
}

export function useFilters(apartments: Apartment[]): UseFiltersReturn {
    const [filters, setFilters] = useState<FiltersState>(defaultFilters)
    const [sortDimension, setSortDimension] = useState<SortDimension>("score")
    const [selectedIds, setSelectedIds] = useState<number[]>([])
    const [refreshDomains, setRefreshDomains] = useState<RefreshDomain[]>([
        "vendor",
        "geocode",
        "commute",
        "subway",
        "poi",
    ])

    const sortedAndFilteredApartments = useMemo(() => {
        return filterApartments(
            [...apartments].sort(getSortComparator(sortDimension)),
            filters
        )
    }, [apartments, filters, sortDimension])

    const selectedVisibleIds = selectedIds.filter((id) =>
        sortedAndFilteredApartments.some((apartment) => apartment.id === id)
    )
    const selectedCount = selectedIds.length

    function updateFilter<K extends keyof FiltersState>(
        key: K,
        value: FiltersState[K]
    ) {
        setFilters((current) => ({
            ...current,
            [key]: value,
        }))
    }

    function toggleRefreshDomain(domain: RefreshDomain) {
        setRefreshDomains((current) => {
            if (current.includes(domain)) {
                if (current.length === 1) {
                    return current
                }
                return current.filter((item) => item !== domain)
            }
            return [...current, domain]
        })
    }

    function toggleSelectedApartment(apartmentId: number) {
        setSelectedIds((current) =>
            current.includes(apartmentId)
                ? current.filter((id) => id !== apartmentId)
                : [...current, apartmentId]
        )
    }

    function toggleSelectVisible() {
        if (
            selectedVisibleIds.length === sortedAndFilteredApartments.length &&
            sortedAndFilteredApartments.length > 0
        ) {
            setSelectedIds((current) =>
                current.filter((id) => !selectedVisibleIds.includes(id))
            )
            return
        }
        setSelectedIds((current) =>
            Array.from(
                new Set([
                    ...current,
                    ...sortedAndFilteredApartments.map(
                        (apartment) => apartment.id
                    ),
                ])
            )
        )
    }

    return {
        filters,
        sortDimension,
        setSortDimension,
        selectedIds,
        refreshDomains,
        setRefreshDomains,
        sortedAndFilteredApartments,
        selectedVisibleIds,
        selectedCount,
        updateFilter,
        toggleRefreshDomain,
        toggleSelectedApartment,
        toggleSelectVisible,
    }
}
