import type React from "react"
import { useEffect, useState } from "react"
import { normalizeApartment } from "../apartment-utils"
import type { ApartmentSourceState, DataSource } from "../api"
import {
    emitOperationalTelemetry,
    loadApartments,
    refreshApartments,
    saveApartment,
    setOperationalFlowContext
} from "../api"
import { invalidateMapDataSnapshot } from "../map/map-data-cache"
import type { Apartment, ApartmentDraft, RefreshDomain } from "../types"

export interface UseApartmentsReturn {
    apartments: Apartment[]
    dataSource: DataSource
    sourceState: ApartmentSourceState
    vendorEnrichmentEnabled: boolean
    setApartments: React.Dispatch<React.SetStateAction<Apartment[]>>
    setDataSource: React.Dispatch<React.SetStateAction<DataSource>>
    loading: boolean
    saving: boolean
    setSaving: React.Dispatch<React.SetStateAction<boolean>>
    refreshDomains: RefreshDomain[]
    setRefreshDomains: React.Dispatch<React.SetStateAction<RefreshDomain[]>>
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
    const [vendorEnrichmentEnabled, setVendorEnrichmentEnabled] =
        useState(false)
    const [loading, setLoading] = useState<boolean>(initialApartments == null)
    const [saving, setSaving] = useState(false)
    const [refreshDomains, setRefreshDomains] = useState<RefreshDomain[]>([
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
        setOperationalFlowContext({ flow_name: "apartment_load" })

        loadApartments()
            .then(
                ({
                    apartments: loadedApartments,
                    source,
                    sourceState: loadedSourceState,
                    requestId,
                    vendorEnrichmentEnabled: nextVendorEnrichmentEnabled
                }) => {
                    emitOperationalTelemetry({
                        event_name: "apartment_load",
                        flow_name: "apartment_load",
                        outcome: source === "api" ? "success" : "fallback",
                        request_id: requestId,
                        context: {
                            source_state: loadedSourceState,
                            source
                        }
                    })
                    setOperationalFlowContext({
                        flow_name: "apartment_load",
                        request_id: requestId
                    })

                    if (cancelled) {
                        return
                    }

                    setApartments(loadedApartments)
                    setDataSource(source)
                    setSourceState(loadedSourceState)
                    setVendorEnrichmentEnabled(nextVendorEnrichmentEnabled)
                }
            )
            .finally(() => {
                if (!cancelled) {
                    setLoading(false)
                }
                setOperationalFlowContext(null)
            })

        return () => {
            cancelled = true
            setOperationalFlowContext(null)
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
            emitOperationalTelemetry({
                event_name: "apartment_refresh",
                flow_name: "refresh",
                outcome: result.source === "api" ? "success" : "fallback",
                request_id: result.requestId,
                context: {
                    apartment_count: 1,
                    source_state: result.sourceState
                }
            })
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
        setOperationalFlowContext({ flow_name: "apartment_save" })

        try {
            const normalized = normalizeApartment(draft)
            const {
                apartment,
                source,
                sourceState: savedSourceState,
                requestId,
                vendorEnrichmentEnabled: nextVendorEnrichmentEnabled
            } = await saveApartment(normalized, isNew)
            emitOperationalTelemetry({
                event_name: "apartment_save",
                flow_name: "apartment_save",
                outcome: source === "api" ? "success" : "fallback",
                request_id: requestId,
                context: {
                    source_state: savedSourceState,
                    is_new: isNew
                }
            })
            setOperationalFlowContext({
                flow_name: "apartment_save",
                request_id: requestId
            })
            if (source === "api") {
                setDataSource(source)
                setSourceState(savedSourceState)
                setVendorEnrichmentEnabled(nextVendorEnrichmentEnabled)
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
            emitOperationalTelemetry({
                event_name: "apartment_save",
                flow_name: "apartment_save",
                outcome: "failure",
                context: {
                    is_new: isNew
                }
            })
            setErrorState({
                message: `Failed to ${isNew ? "add" : "update"} apartment. Please try again.`,
                retry: () => handleSaveApartment(draft, isNew, closeDrawer)
            })
        } finally {
            setSaving(false)
            setOperationalFlowContext(null)
        }
    }

    async function handleRefresh(
        apartmentIds: number[],
        domains: RefreshDomain[]
    ) {
        if (apartmentIds.length === 0) {
            return
        }

        setOperationalFlowContext({ flow_name: "refresh" })
        try {
            const result = await refreshApartments(apartmentIds, domains)
            setVendorEnrichmentEnabled(result.vendorEnrichmentEnabled)
            emitOperationalTelemetry({
                event_name: "apartment_refresh",
                flow_name: "refresh",
                outcome:
                    result.source === "api"
                        ? result.results?.some(item => !item.success)
                            ? "failure"
                            : "success"
                        : "fallback",
                request_id: result.requestId,
                context: {
                    apartment_count: apartmentIds.length,
                    failed_count:
                        result.results?.filter(item => !item.success).length ??
                        0,
                    source_state: result.sourceState
                }
            })
            setOperationalFlowContext({
                flow_name: "refresh",
                request_id: result.requestId
            })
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
            emitOperationalTelemetry({
                event_name: "apartment_refresh",
                flow_name: "refresh",
                outcome: "failure",
                context: {
                    apartment_count: apartmentIds.length
                }
            })
            setErrorState({
                message: `Failed to refresh ${apartmentIds.length} apartment${apartmentIds.length > 1 ? "s" : ""}. Tap to retry.`,
                retry: () => handleRefresh(apartmentIds, domains)
            })
        } finally {
            setOperationalFlowContext(null)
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
        vendorEnrichmentEnabled,
        setApartments,
        setDataSource,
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
