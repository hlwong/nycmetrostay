import type React from "react"
import { useEffect, useState } from "react"
import type { DataSource } from "../api"
import {
    defaultPreferences,
    emitOperationalTelemetry,
    loadApartments,
    loadPreferences,
    savePreferences,
    setOperationalFlowContext
} from "../api"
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
        loadPreferences().then(({ preferences: loadedPreferences }) => {
            setPreferences(loadedPreferences)
        })
    }, [])

    async function handleSavePreferences(
        nextPreferences: Preferences,
        setDataSource: (source: DataSource) => void,
        setApartments: React.Dispatch<React.SetStateAction<Apartment[]>>,
        setFlashMessage: (msg: string) => void
    ) {
        setOperationalFlowContext({ flow_name: "preferences_save" })

        try {
            const {
                preferences: savedPreferences,
                source,
                requestId
            } = await savePreferences(nextPreferences)
            emitOperationalTelemetry({
                event_name: "preferences_save",
                flow_name: "preferences_save",
                outcome: source === "api" ? "success" : "fallback",
                request_id: requestId,
                context: {
                    source
                }
            })
            setPreferences(savedPreferences)
            setDataSource(source)
            setOperationalFlowContext({
                flow_name: "preferences_save",
                request_id: requestId
            })
            try {
                const {
                    apartments: loadedApartments,
                    source: apartmentSource,
                    sourceState: apartmentSourceState,
                    requestId: apartmentsRequestId
                } = await loadApartments()
                emitOperationalTelemetry({
                    event_name: "apartment_load",
                    flow_name: "apartment_load",
                    outcome: apartmentSource === "api" ? "success" : "fallback",
                    request_id: apartmentsRequestId,
                    context: {
                        source: apartmentSource,
                        source_state: apartmentSourceState
                    }
                })
                setApartments(loadedApartments)
                setDataSource(apartmentSource)
                setFlashMessage(
                    "Preferences saved. Apartments rescored using the latest settings."
                )
            } catch {
                emitOperationalTelemetry({
                    event_name: "apartment_load",
                    flow_name: "apartment_load",
                    outcome: "failure",
                    context: {
                        source: source
                    }
                })
            }
        } catch {
            emitOperationalTelemetry({
                event_name: "preferences_save",
                flow_name: "preferences_save",
                outcome: "failure",
                context: {
                    source: "unknown"
                }
            })
        } finally {
            setOperationalFlowContext(null)
        }
    }

    return {
        preferences,
        setPreferences,
        handleSavePreferences
    }
}
