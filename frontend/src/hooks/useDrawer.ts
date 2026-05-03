import { useCallback, useMemo, useRef, useState } from "react"
import { createBlankApartment } from "../apartment-utils"
import type { Apartment, DrawerMode } from "../types"

export interface UseDrawerReturn {
    drawerOpen: boolean
    drawerMode: DrawerMode
    drawerApartmentId: number | null
    activeDrawerApartment: Apartment | null
    openDrawer: (mode: DrawerMode, apartmentId?: number) => void
    closeDrawer: () => void
    restoreDrawerFocus: () => void
}

export function useDrawer(apartments: Apartment[]): UseDrawerReturn {
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [drawerMode, setDrawerMode] = useState<DrawerMode>("add")
    const [drawerApartmentId, setDrawerApartmentId] = useState<number | null>(
        null
    )
    const returnFocusRef = useRef<HTMLElement | null>(null)

    const focusReturnTarget = useCallback(() => {
        const trigger = returnFocusRef.current
        if (
            trigger?.isConnected &&
            !trigger.closest('[data-slot="sheet-content"]')
        ) {
            trigger.focus({ preventScroll: true })
            return
        }

        const activeTabPanel = document.querySelector<HTMLElement>(
            '.tab-panel[data-tab="board"]:not([hidden])'
        )
        const fallbackRoot =
            activeTabPanel ?? document.querySelector<HTMLElement>("header")
        const fallback = fallbackRoot?.querySelector<HTMLElement>(
            "button, input, select, textarea, [tabindex]:not([tabindex='-1'])"
        )
        fallback?.focus({ preventScroll: true })
    }, [])

    const closeDrawer = useCallback(() => {
        setDrawerOpen(false)
        setDrawerApartmentId(null)
    }, [])

    const activeDrawerApartment = useMemo(() => {
        if (!drawerOpen) {
            return null
        }

        if (drawerMode === "add") {
            const nextId =
                apartments.reduce(
                    (max, apartment) => Math.max(max, apartment.id),
                    100
                ) + 1
            return createBlankApartment(nextId)
        }

        return (
            apartments.find(apartment => apartment.id === drawerApartmentId) ??
            null
        )
    }, [apartments, drawerApartmentId, drawerMode, drawerOpen])

    function openDrawer(mode: DrawerMode, apartmentId?: number) {
        const activeElement = document.activeElement
        returnFocusRef.current =
            activeElement instanceof HTMLElement &&
            activeElement !== document.body
                ? activeElement
                : null
        setDrawerMode(mode)
        setDrawerApartmentId(apartmentId ?? null)
        setDrawerOpen(true)
    }

    return {
        drawerOpen,
        drawerMode,
        drawerApartmentId,
        activeDrawerApartment,
        openDrawer,
        closeDrawer,
        restoreDrawerFocus: focusReturnTarget
    }
}
