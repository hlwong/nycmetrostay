import { useEffect, useState } from "react"
import { normalizeApartment } from "../apartment-utils"
import type { ApartmentSourceState, DataSource } from "../api"
import { loadApartments, refreshApartments, saveApartment } from "../api"
import { invalidateMapDataSnapshot } from "../map/map-data-cache"
import type { Apartment, ApartmentDraft, RefreshDomain } from "../types"

export interface UseApartmentsReturn {
    apartments: Apartment[]
    dataSource: DataSource
    sourceState: ApartmentSourceState
    loading: boolean
    saving: boolean
    setSaving: (saving: boolean) => void
    refreshDomains: RefreshDomain[]
    setRefreshDomains: (domains: RefreshDomain[]) => void
    handleSaveApartment: (
        draft: ApartmentDraft,
        isNew: boolean,
        closeDrawer: () => void
    ) => Promise<void>
    handleRefresh: (
        apartmentIds: number[],
        domains: RefreshDomain[]
    ) => Promise<void>
    handleRefreshVisible: (
        sortedAndFilteredApartments: Apartment[]
    ) => Promise<void>
}

export function useApartments({
    initialApartments,
    initialSource,
    setFlashMessage,
    setErrorState
}: {
    initialApartments?: Apartment[]
    initialSource?: DataSource
    setFlashMessage: (msg: string) => void
    setErrorState: (
        state: { message: string; retry?: () => void } | null
    ) => void
}): UseApartmentsReturn {
    const [apartments, setApartments] = useState<Apartment[]>(
        initialApartments ?? []
    )
    const [dataSource, setDataSource] = useState<DataSource>(
        initialSource ?? "demo"
    )
    const [sourceState, setSourceState] = useState<ApartmentSourceState>(
        initialSource ?? "demo"
    )
    const [loading, setLoading] = useState<boolean>(initialApartments == null)
    const [saving, setSaving] = useState(false)
    const [refreshDomains, setRefreshDomains] = useState<RefreshDomain[]>([
        "vendor",
        "geocode",
        "commute",
        "subway",
        "poi"
    ])

    // Load apartments on mount
    useEffect(() => {
        if (initialApartments != null) {
            return
        }

        let cancelled = false
        setLoading(true)

        loadApartments()
            .then(
                ({
                    apartments: loadedApartments,
                    source,
                    sourceState: loadedSourceState
                }) => {
                    if (cancelled) {
                        return
                    }

                    setApartments(loadedApartments)
                    setDataSource(source)
                    setSourceState(loadedSourceState)
                }
            )
            .finally(() => {
                if (!cancelled) {
                    setLoading(false)
                }
            })

        return () => {
            cancelled = true
        }
    }, [initialApartments])

    function applyRefreshedApartments(
        refreshedApartments: Apartment[],
        nextSourceState: ApartmentSourceState
    ) {
        if (refreshedApartments.length === 0) {
            return
        }

        setDataSource("api")
        setSourceState(nextSourceState)

        const refreshedById = new Map<number, Apartment>(
            refreshedApartments.map(
                apartment => [apartment.id, apartment] as const
            )
        )
        setApartments(current =>
            current.map(
                apartment => refreshedById.get(apartment.id) ?? apartment
            )
        )
    }

    async function autoEnrichCreatedApartment(apartmentId: number) {
        try {
            const result = await refreshApartments(
                [apartmentId],
                ["geocode", "poi"]
            )
            if (result.source === "api") {
                applyRefreshedApartments(result.apartments, result.sourceState)
            }
        } catch {
            // Automatic enrichment is best-effort.
        } finally {
            await invalidateMapDataSnapshot()
        }
    }

    async function handleSaveApartment(
        draft: ApartmentDraft,
        isNew: boolean,
        closeDrawer: () => void
    ) {
        setSaving(true)

        try {
            const normalized = normalizeApartment(draft)
            const {
                apartment,
                source,
                sourceState: savedSourceState
            } = await saveApartment(normalized, isNew)
            if (source === "api") {
                setDataSource(source)
                setSourceState(savedSourceState)
                setApartments(current =>
                    isNew
                        ? [...current, apartment]
                        : current.map(item =>
                              item.id === apartment.id ? apartment : item
                          )
                )
                setErrorState(null)
                setFlashMessage(
                    isNew
                        ? "Apartment added to the workbench."
                        : "Apartment updated."
                )
                closeDrawer()
                if (isNew) {
                    void autoEnrichCreatedApartment(apartment.id)
                }
                return
            }

            setErrorState({
                message: `Failed to ${isNew ? "add" : "update"} apartment. Please try again.`,
                retry: () => handleSaveApartment(draft, isNew, closeDrawer)
            })
        } catch {
            setErrorState({
                message: `Failed to ${isNew ? "add" : "update"} apartment. Please try again.`,
                retry: () => handleSaveApartment(draft, isNew, closeDrawer)
            })
        } finally {
            setSaving(false)
        }
    }

    async function handleRefresh(
        apartmentIds: number[],
        domains: RefreshDomain[]
    ) {
        if (apartmentIds.length === 0) {
            return
        }

        try {
            const result = await refreshApartments(apartmentIds, domains)
            if (result.source === "api") {
                applyRefreshedApartments(result.apartments, result.sourceState)
                setErrorState(null)

                const failedCount =
                    result.results?.filter(item => !item.success).length ?? 0
                if (failedCount > 0) {
                    setFlashMessage(
                        `Refresh completed with ${failedCount} failure${failedCount > 1 ? "s" : ""}.`
                    )
                } else {
                    setFlashMessage(
                        apartmentIds.length === 1
                            ? "Apartment refresh requested."
                            : `Refresh requested for ${apartmentIds.length} apartments.`
                    )
                }
                return
            }

            setErrorState({
                message: `Failed to refresh ${apartmentIds.length} apartment${apartmentIds.length > 1 ? "s" : ""}. Tap to retry.`,
                retry: () => handleRefresh(apartmentIds, domains)
            })
        } catch {
            setErrorState({
                message: `Failed to refresh ${apartmentIds.length} apartment${apartmentIds.length > 1 ? "s" : ""}. Tap to retry.`,
                retry: () => handleRefresh(apartmentIds, domains)
            })
        }
    }

    async function handleRefreshVisible(
        sortedAndFilteredApartments: Apartment[]
    ) {
        if (sortedAndFilteredApartments.length === 0) {
            return
        }
        const ids = sortedAndFilteredApartments.map(a => a.id)
        await handleRefresh(ids, refreshDomains)
    }

    return {
        apartments,
        dataSource,
        sourceState,
        loading,
        saving,
        setSaving,
        refreshDomains,
        setRefreshDomains,
        handleSaveApartment,
        handleRefresh,
        handleRefreshVisible
    }
}
