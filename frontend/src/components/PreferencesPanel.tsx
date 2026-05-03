import { useEffect, useId, useState } from "react"
import type { Importance, Preferences } from "../types"
import { formatTime } from "../workbench"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "./ui/card"
import { Checkbox } from "./ui/checkbox"
import { Field, FieldGroup, FieldLabel, FieldSet } from "./ui/field"
import { Input } from "./ui/input"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "./ui/select"

export function PreferenceSelect({
    id,
    label,
    value,
    onChange
}: {
    id: string
    label: string
    value: Importance
    onChange: (value: Importance) => void
}) {
    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Select
                value={value}
                onValueChange={next => onChange(next as Importance)}
            >
                <SelectTrigger id={id} aria-label={label} className="w-full">
                    <SelectValue placeholder={label} />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        <SelectItem value="must_have">Must have</SelectItem>
                        <SelectItem value="nice_to_have">
                            Nice to have
                        </SelectItem>
                        <SelectItem value="dont_care">Don't care</SelectItem>
                    </SelectGroup>
                </SelectContent>
            </Select>
        </Field>
    )
}

function PreferenceNumberField({
    id,
    label,
    value,
    onChange,
    step,
    min,
    max
}: {
    id: string
    label: string
    value: number
    onChange: (value: number) => void
    step?: number
    min?: number
    max?: number
}) {
    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
                id={id}
                type="number"
                step={step}
                min={min}
                max={max}
                value={value}
                onChange={event => onChange(Number(event.target.value))}
            />
        </Field>
    )
}

function PreferenceTextField({
    id,
    label,
    value,
    onChange,
    placeholder
}: {
    id: string
    label: string
    value: string
    onChange: (value: string) => void
    placeholder?: string
}) {
    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
                id={id}
                value={value}
                placeholder={placeholder}
                onChange={event => onChange(event.target.value)}
            />
        </Field>
    )
}

interface PreferencesPanelProps {
    onSave: (preferences: Preferences) => Promise<void>
    preferences: Preferences
}

function formatCompactBudget(preferences: Preferences): string {
    return `$${preferences.budgetMin.toLocaleString()}-$${preferences.budgetMax.toLocaleString()}`
}

export function PreferencesPanel({
    onSave,
    preferences
}: PreferencesPanelProps) {
    const [draft, setDraft] = useState<Preferences>(preferences)
    const [saving, setSaving] = useState(false)
    const idPrefix = useId()

    useEffect(() => {
        setDraft(preferences)
    }, [preferences])

    function update<K extends keyof Preferences>(
        key: K,
        value: Preferences[K]
    ) {
        setDraft(current => ({ ...current, [key]: value }))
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
        <Card className="overflow-hidden">
            <CardHeader className="gap-4 border-b">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-2">
                        <CardTitle>Preferences</CardTitle>
                        <CardDescription>
                            Search bounds, commute timing, and home priorities
                            in one place.
                        </CardDescription>
                    </div>
                    <Button
                        variant="secondary"
                        type="button"
                        onClick={handleSubmit}
                        disabled={saving}
                    >
                        {saving ? "Saving…" : "Save preferences"}
                    </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">
                        Budget {formatCompactBudget(draft)}
                    </Badge>
                    <Badge variant="secondary">
                        Arrive{" "}
                        {formatTime(
                            draft.commuteArriveByHour,
                            draft.commuteArriveByMinute
                        )}
                    </Badge>
                    <Badge variant="secondary">
                        POI {draft.poiRadiusMiles} mi
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-4 pt-4">
                <Card size="sm" className="overflow-hidden">
                    <CardHeader>
                        <CardTitle>Search bounds</CardTitle>
                        <CardDescription>
                            Keep the numeric constraints compact and comparable.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <FieldSet>
                            <FieldGroup className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                <PreferenceNumberField
                                    id={`${idPrefix}-budget-min`}
                                    label="Budget min"
                                    value={draft.budgetMin}
                                    onChange={value =>
                                        update("budgetMin", value)
                                    }
                                />
                                <PreferenceNumberField
                                    id={`${idPrefix}-budget-max`}
                                    label="Budget max"
                                    value={draft.budgetMax}
                                    onChange={value =>
                                        update("budgetMax", value)
                                    }
                                />
                                <PreferenceNumberField
                                    id={`${idPrefix}-poi-radius`}
                                    label="POI radius (miles)"
                                    step={0.25}
                                    value={draft.poiRadiusMiles}
                                    onChange={value =>
                                        update("poiRadiusMiles", value)
                                    }
                                />
                                <PreferenceNumberField
                                    id={`${idPrefix}-sq-ft-min`}
                                    label="Sq ft min"
                                    value={draft.squareFeetMin}
                                    onChange={value =>
                                        update("squareFeetMin", value)
                                    }
                                />
                                <PreferenceNumberField
                                    id={`${idPrefix}-sq-ft-ideal`}
                                    label="Sq ft ideal"
                                    value={draft.squareFeetIdeal}
                                    onChange={value =>
                                        update("squareFeetIdeal", value)
                                    }
                                />
                                <PreferenceTextField
                                    id={`${idPrefix}-commute-destination`}
                                    label="Commute destination"
                                    value={draft.commuteDestination}
                                    onChange={value =>
                                        update("commuteDestination", value)
                                    }
                                    placeholder="Office address"
                                />
                                <PreferenceNumberField
                                    id={`${idPrefix}-bedrooms-min`}
                                    label="Bedrooms min"
                                    value={draft.bedroomsMin}
                                    onChange={value =>
                                        update("bedroomsMin", value)
                                    }
                                />
                                <PreferenceNumberField
                                    id={`${idPrefix}-bedrooms-max`}
                                    label="Bedrooms max"
                                    value={draft.bedroomsMax}
                                    onChange={value =>
                                        update("bedroomsMax", value)
                                    }
                                />
                                <PreferenceNumberField
                                    id={`${idPrefix}-bathrooms-min`}
                                    label="Bathrooms min"
                                    step={0.5}
                                    value={draft.bathroomsMin}
                                    onChange={value =>
                                        update("bathroomsMin", value)
                                    }
                                />
                                <PreferenceNumberField
                                    id={`${idPrefix}-bathrooms-max`}
                                    label="Bathrooms max"
                                    step={0.5}
                                    value={draft.bathroomsMax}
                                    onChange={value =>
                                        update("bathroomsMax", value)
                                    }
                                />
                            </FieldGroup>
                        </FieldSet>
                    </CardContent>
                </Card>

                <Card size="sm" className="overflow-hidden">
                    <CardHeader>
                        <CardTitle>Commute window</CardTitle>
                        <CardDescription>
                            Preserve a single arrival target.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <FieldSet>
                            <div className="mb-3">
                                <Badge variant="secondary">
                                    Arrive{" "}
                                    {formatTime(
                                        draft.commuteArriveByHour,
                                        draft.commuteArriveByMinute
                                    )}
                                </Badge>
                            </div>
                            <FieldGroup className="grid gap-3 md:grid-cols-2">
                                <PreferenceNumberField
                                    id={`${idPrefix}-arrive-hour`}
                                    label="Arrive hour"
                                    min={0}
                                    max={23}
                                    value={draft.commuteArriveByHour}
                                    onChange={value =>
                                        update("commuteArriveByHour", value)
                                    }
                                />
                                <PreferenceNumberField
                                    id={`${idPrefix}-arrive-minute`}
                                    label="Arrive minute"
                                    min={0}
                                    max={59}
                                    value={draft.commuteArriveByMinute}
                                    onChange={value =>
                                        update("commuteArriveByMinute", value)
                                    }
                                />
                            </FieldGroup>
                        </FieldSet>
                    </CardContent>
                </Card>

                <Card size="sm" className="overflow-hidden">
                    <CardHeader>
                        <CardTitle>Home priorities</CardTitle>
                        <CardDescription>
                            Keep amenity importance and laundry rules in one
                            place.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <FieldSet>
                            <FieldGroup className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                <PreferenceSelect
                                    id={`${idPrefix}-elevator-importance`}
                                    label="Elevator"
                                    value={draft.elevatorImportance}
                                    onChange={value =>
                                        update("elevatorImportance", value)
                                    }
                                />
                                <PreferenceSelect
                                    id={`${idPrefix}-laundry-importance`}
                                    label="Laundry"
                                    value={draft.laundryImportance}
                                    onChange={value =>
                                        update("laundryImportance", value)
                                    }
                                />
                                <PreferenceSelect
                                    id={`${idPrefix}-dishwasher-importance`}
                                    label="Dishwasher"
                                    value={draft.dishwasherImportance}
                                    onChange={value =>
                                        update("dishwasherImportance", value)
                                    }
                                />
                                <PreferenceSelect
                                    id={`${idPrefix}-doorman-importance`}
                                    label="Doorman"
                                    value={draft.doormanImportance}
                                    onChange={value =>
                                        update("doormanImportance", value)
                                    }
                                />
                                <PreferenceSelect
                                    id={`${idPrefix}-live-in-super-importance`}
                                    label="Live-in super"
                                    value={draft.liveInSuperImportance}
                                    onChange={value =>
                                        update("liveInSuperImportance", value)
                                    }
                                />
                                <Field
                                    orientation="horizontal"
                                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2"
                                >
                                    <Checkbox
                                        id={`${idPrefix}-laundry-preference`}
                                        checked={draft.laundryInUnitPreferred}
                                        onCheckedChange={checked =>
                                            update(
                                                "laundryInUnitPreferred",
                                                checked === true
                                            )
                                        }
                                    />
                                    <FieldLabel
                                        htmlFor={`${idPrefix}-laundry-preference`}
                                        className="flex-1"
                                    >
                                        Prefer in-unit laundry over in-building
                                    </FieldLabel>
                                </Field>
                            </FieldGroup>
                        </FieldSet>
                    </CardContent>
                </Card>
            </CardContent>
        </Card>
    )
}
