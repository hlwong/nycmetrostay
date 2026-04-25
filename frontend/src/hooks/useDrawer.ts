import { useEffect, useMemo, useState } from "react"
import type { Apartment, DrawerMode } from "../types"
import { createBlankApartment } from "../apartment-utils"

export interface UseDrawerReturn {
    drawerOpen: boolean
    drawerMode: DrawerMode
    drawerApartmentId: number | null
    activeDrawerApartment: Apartment | null
    openDrawer: (mode: DrawerMode, apartmentId?: number) => void
    closeDrawer: () => void
}

export function useDrawer(apartments: Apartment[]): UseDrawerReturn {
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [drawerMode, setDrawerMode] = useState<DrawerMode>("add")
    const [drawerApartmentId, setDrawerApartmentId] = useState<number | null>(
        null
    )

    // Drawer Escape key handler
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && drawerOpen) {
                closeDrawer()
            }
        }
        document.addEventListener("keydown", handleKeyDown)
        return () => document.removeEventListener("keydown", handleKeyDown)
    }, [drawerOpen])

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
            apartments.find(
                (apartment) => apartment.id === drawerApartmentId
            ) ?? null
        )
    }, [apartments, drawerApartmentId, drawerMode, drawerOpen])

    function openDrawer(mode: DrawerMode, apartmentId?: number) {
        setDrawerMode(mode)
        setDrawerApartmentId(apartmentId ?? null)
        setDrawerOpen(true)
    }

    function closeDrawer() {
        setDrawerOpen(false)
        setDrawerApartmentId(null)
    }

    return {
        drawerOpen,
        drawerMode,
        drawerApartmentId,
        activeDrawerApartment,
        openDrawer,
        closeDrawer,
    }
}
