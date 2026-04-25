import { useEffect, useState } from "react"
import type { Importance, Preferences } from "../types"
import { formatTime } from "../workbench"

export function PreferenceSelect({
    label,
    value,
    onChange,
}: {
    label: string
    value: Importance
    onChange: (value: Importance) => void
}) {
    return (
        <label>
            {label}
            <select
                value={value}
                onChange={(event) => onChange(event.target.value as Importance)}
            >
                <option value="must_have">Must have</option>
                <option value="nice_to_have">Nice to have</option>
                <option value="dont_care">Don't care</option>
            </select>
        </label>
    )
}

interface PreferencesPanelProps {
    onSave: (preferences: Preferences) => Promise<void>
    preferences: Preferences
}

export function PreferencesPanel({
    onSave,
    preferences,
}: PreferencesPanelProps) {
    const [draft, setDraft] = useState<Preferences>(preferences)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        setDraft(preferences)
    }, [preferences])

    function update<K extends keyof Preferences>(
        key: K,
        value: Preferences[K]
    ) {
        setDraft((current) => ({ ...current, [key]: value }))
    }

    async function handleSubmit() {
        setSaving(true)
        try {
            await onSave(draft)
        } finally {
            setSaving(false)
        }
    }

    return (
        <details className="control-group preferences-group">
            <summary className="group-title">Preferences</summary>
            <label>
                Budget min
                <input
                    type="number"
                    value={draft.budgetMin}
                    onChange={(event) =>
                        update("budgetMin", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Budget max
                <input
                    type="number"
                    value={draft.budgetMax}
                    onChange={(event) =>
                        update("budgetMax", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Sq ft min
                <input
                    type="number"
                    value={draft.squareFeetMin}
                    onChange={(event) =>
                        update("squareFeetMin", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Sq ft ideal
                <input
                    type="number"
                    value={draft.squareFeetIdeal}
                    onChange={(event) =>
                        update("squareFeetIdeal", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Bedrooms min
                <input
                    type="number"
                    value={draft.bedroomsMin}
                    onChange={(event) =>
                        update("bedroomsMin", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Bedrooms max
                <input
                    type="number"
                    value={draft.bedroomsMax}
                    onChange={(event) =>
                        update("bedroomsMax", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Bathrooms min
                <input
                    type="number"
                    step="0.5"
                    value={draft.bathroomsMin}
                    onChange={(event) =>
                        update("bathroomsMin", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Bathrooms max
                <input
                    type="number"
                    step="0.5"
                    value={draft.bathroomsMax}
                    onChange={(event) =>
                        update("bathroomsMax", Number(event.target.value))
                    }
                />
            </label>
            <label>
                POI radius (miles)
                <input
                    type="number"
                    step="0.25"
                    value={draft.poiRadiusMiles}
                    onChange={(event) =>
                        update("poiRadiusMiles", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Commute destination
                <input
                    value={draft.commuteDestination}
                    onChange={(event) =>
                        update("commuteDestination", event.target.value)
                    }
                    placeholder="Office address"
                />
            </label>
            <div className="arrive-display">
                <span className="arrive-label">
                    Arrive{" "}
                    {formatTime(
                        draft.commuteArriveByHour,
                        draft.commuteArriveByMinute
                    )}
                </span>
            </div>
            <div className="field-row">
                <label>
                    Arrive hour
                    <input
                        type="number"
                        min="0"
                        max="23"
                        value={draft.commuteArriveByHour}
                        onChange={(event) =>
                            update(
                                "commuteArriveByHour",
                                Number(event.target.value)
                            )
                        }
                    />
                </label>
                <label>
                    Arrive minute
                    <input
                        type="number"
                        min="0"
                        max="59"
                        value={draft.commuteArriveByMinute}
                        onChange={(event) =>
                            update(
                                "commuteArriveByMinute",
                                Number(event.target.value)
                            )
                        }
                    />
                </label>
            </div>
            <div className="field-row">
                <PreferenceSelect
                    label="Elevator"
                    value={draft.elevatorImportance}
                    onChange={(value) => update("elevatorImportance", value)}
                />
                <PreferenceSelect
                    label="Laundry"
                    value={draft.laundryImportance}
                    onChange={(value) => update("laundryImportance", value)}
                />
                <PreferenceSelect
                    label="Dishwasher"
                    value={draft.dishwasherImportance}
                    onChange={(value) => update("dishwasherImportance", value)}
                />
                <PreferenceSelect
                    label="Doorman"
                    value={draft.doormanImportance}
                    onChange={(value) => update("doormanImportance", value)}
                />
                <PreferenceSelect
                    label="Live-in super"
                    value={draft.liveInSuperImportance}
                    onChange={(value) => update("liveInSuperImportance", value)}
                />
            </div>
            <label>
                <input
                    type="checkbox"
                    checked={draft.laundryInUnitPreferred}
                    onChange={(event) =>
                        update("laundryInUnitPreferred", event.target.checked)
                    }
                />
                Prefer in-unit laundry over in-building
            </label>
            <button
                className="secondary-button"
                type="button"
                onClick={handleSubmit}
                disabled={saving}
            >
                {saving ? "Saving…" : "Save preferences"}
            </button>
        </details>
    )
}
