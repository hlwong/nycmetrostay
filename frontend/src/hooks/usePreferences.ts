import type React from "react"
import { useEffect, useState } from "react"
import type { DataSource } from "../api"
import { defaultPreferences, loadApartments, savePreferences } from "../api"
import type { Apartment, Preferences } from "../types"

export interface UsePreferencesReturn {
    preferences: Preferences
    setPreferences: (prefs: Preferences) => void
    handleSavePreferences: (
        nextPreferences: Preferences,
        setDataSource: (source: DataSource) => void,
        setApartments: React.Dispatch<React.SetStateAction<Apartment[]>>,
        setFlashMessage: (msg: string) => void
    ) => Promise<void>
}

export function usePreferences(): UsePreferencesReturn {
    const [preferences, setPreferences] =
        useState<Preferences>(defaultPreferences)

    // Load preferences on mount
    useEffect(() => {
        import("../api").then(({ loadPreferences }) => {
            loadPreferences().then(({ preferences: loadedPreferences }) => {
                setPreferences(loadedPreferences)
            })
        })
    }, [])

    async function handleSavePreferences(
        nextPreferences: Preferences,
        setDataSource: (source: DataSource) => void,
        setApartments: React.Dispatch<React.SetStateAction<Apartment[]>>,
        setFlashMessage: (msg: string) => void
    ) {
        const { source } = await savePreferences(nextPreferences)
        setPreferences(nextPreferences)
        setDataSource(source)
        const { apartments: loadedApartments, source: apartmentSource } =
            await loadApartments()
        setApartments(loadedApartments)
        setDataSource(apartmentSource)
        setFlashMessage(
            "Preferences saved. Apartments rescored using the latest settings."
        )
    }

    return {
        preferences,
        setPreferences,
        handleSavePreferences
    }
}
