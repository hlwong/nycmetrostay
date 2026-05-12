import { useEffect, useReducer, useRef } from "react"
import { toast } from "sonner"
import { loadScoringWithFallback, saveScoring } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select"
import type { Importance, Scoring } from "@/types"

function importanceOptions(): Importance[] {
    return ["must_have", "nice_to_have", "dont_care"]
}

function importanceLabel(value: Importance): string {
    switch (value) {
        case "must_have":
            return "Required"
        case "nice_to_have":
            return "Preferred"
        case "dont_care":
            return "Don't Care"
    }
}

export function ScoringConfigPanel({ onApplied }: { onApplied?: () => void }) {
    interface ConfigState {
        config: Scoring | null
        loading: boolean
        applying: boolean
    }
    const [state, dispatch] = useReducer(
        (prev: ConfigState, next: Partial<ConfigState>) => ({
            ...prev,
            ...next
        }),
        { config: null, loading: true, applying: false }
    )
    const { config, loading, applying } = state
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        loadScoringWithFallback()
            .then(result => {
                dispatch({ config: result.scoring, loading: false })
            })
            .catch(() => {
                dispatch({ loading: false })
            })
    }, [])

    function updateField<K extends keyof Scoring>(key: K, value: Scoring[K]) {
        dispatch({ config: config ? { ...config, [key]: value } : null })

        if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
        saveTimerRef.current = setTimeout(() => {
            if (!config) return
            saveScoring({ ...config, [key]: value }).catch(() => {
                toast.error("Failed to save scoring config")
            })
        }, 300)
    }

    async function handleApply() {
        if (!config) return
        dispatch({ applying: true })
        try {
            if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current)
                saveTimerRef.current = null
            }
            await saveScoring(config)
            toast.success("Scoring config applied")
            onApplied?.()
        } catch {
            toast.error("Failed to save scoring config")
        } finally {
            dispatch({ applying: false })
        }
    }

    if (loading) {
        return (
            <div className="text-muted-foreground text-sm">
                Loading scoring config…
            </div>
        )
    }

    if (!config) {
        return (
            <div className="text-muted-foreground text-sm">
                Unable to load scoring config.
                <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full"
                    onClick={() => window.location.reload()}
                >
                    Retry
                </Button>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Budget
                </Label>
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Budget Min</Label>
                        <Input
                            type="number"
                            value={config.budgetMin}
                            onChange={e =>
                                updateField("budgetMin", Number(e.target.value))
                            }
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Budget Max</Label>
                        <Input
                            type="number"
                            value={config.budgetMax}
                            onChange={e =>
                                updateField("budgetMax", Number(e.target.value))
                            }
                        />
                    </div>
                </div>
            </div>

            <hr className="border-border/60" />

            <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Bedrooms & Bathrooms
                </Label>
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Bedrooms Min</Label>
                        <Input
                            type="number"
                            value={config.bedroomsMin}
                            onChange={e =>
                                updateField(
                                    "bedroomsMin",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Bedrooms Max</Label>
                        <Input
                            type="number"
                            value={config.bedroomsMax}
                            onChange={e =>
                                updateField(
                                    "bedroomsMax",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Bathrooms Min</Label>
                        <Input
                            type="number"
                            step="0.5"
                            value={config.bathroomsMin}
                            onChange={e =>
                                updateField(
                                    "bathroomsMin",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Bathrooms Max</Label>
                        <Input
                            type="number"
                            step="0.5"
                            value={config.bathroomsMax}
                            onChange={e =>
                                updateField(
                                    "bathroomsMax",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </div>
                </div>
            </div>

            <hr className="border-border/60" />

            <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Square Footage
                </Label>
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Sqft Min</Label>
                        <Input
                            type="number"
                            value={config.squareFeetMin}
                            onChange={e =>
                                updateField(
                                    "squareFeetMin",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Sqft Ideal</Label>
                        <Input
                            type="number"
                            value={config.squareFeetIdeal}
                            onChange={e =>
                                updateField(
                                    "squareFeetIdeal",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </div>
                </div>
            </div>

            <hr className="border-border/60" />

            <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Feature Importance
                </Label>
                <div className="flex flex-col gap-3">
                    {(
                        [
                            ["elevatorImportance", "Elevator"],
                            ["laundryImportance", "Laundry"],
                            ["doormanImportance", "Doorman"],
                            ["liveInSuperImportance", "Live-in Super"],
                            ["dishwasherImportance", "Dishwasher"]
                        ] as const
                    ).map(([key, label]) => (
                        <div
                            key={key}
                            className="flex items-center justify-between gap-3"
                        >
                            <Label className="text-xs">{label}</Label>
                            <Select
                                value={config[key]}
                                onValueChange={value =>
                                    updateField(key, value as Importance)
                                }
                            >
                                <SelectTrigger className="h-7 w-28 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {importanceOptions().map(opt => (
                                        <SelectItem key={opt} value={opt}>
                                            {importanceLabel(opt)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    ))}
                </div>
            </div>

            <hr className="border-border/60" />

            <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    POI Radius (miles)
                </Label>
                <Input
                    type="number"
                    step="0.5"
                    value={config.poiRadiusMiles}
                    onChange={e =>
                        updateField("poiRadiusMiles", Number(e.target.value))
                    }
                />
            </div>

            <hr className="border-border/60" />

            <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Commute Destination
                </Label>
                <Input
                    value={config.commuteDestination}
                    onChange={e =>
                        updateField("commuteDestination", e.target.value)
                    }
                    placeholder="e.g., 350 5th Ave"
                />
                <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Arrive By (hour)</Label>
                        <Input
                            type="number"
                            min={0}
                            max={23}
                            value={config.commuteArriveByHour}
                            onChange={e =>
                                updateField(
                                    "commuteArriveByHour",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Arrive By (min)</Label>
                        <Input
                            type="number"
                            min={0}
                            max={59}
                            value={config.commuteArriveByMinute}
                            onChange={e =>
                                updateField(
                                    "commuteArriveByMinute",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </div>
                </div>
            </div>

            <hr className="border-border/60" />

            <Button
                className="w-full"
                disabled={applying}
                onClick={handleApply}
            >
                {applying ? "Saving…" : "Apply"}
            </Button>
        </div>
    )
}
