import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { loadScoringWithFallback, saveScoring } from "@/api/client"
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger
} from "@/components/ui/accordion"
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
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger
} from "@/components/ui/tooltip"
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

export function ScoringConfigPanel() {
    const [config, setConfig] = useState<Scoring | null>(null)
    const [loading, setLoading] = useState(true)
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        loadScoringWithFallback()
            .then(result => {
                setConfig(result.scoring)
                setLoading(false)
            })
            .catch(() => {
                setLoading(false)
            })
    }, [])

    function updateField<K extends keyof Scoring>(key: K, value: Scoring[K]) {
        setConfig(prev => {
            if (!prev) return prev
            return { ...prev, [key]: value }
        })

        // Debounced save
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
        saveTimerRef.current = setTimeout(() => {
            if (!config) return
            saveScoring({ ...config, [key]: value }).catch(() => {
                toast.error("Failed to save scoring config")
            })
        }, 300)
    }

    if (loading) {
        return (
            <div className="p-4 text-muted-foreground text-sm">
                Loading scoring config...
            </div>
        )
    }

    if (!config) {
        return (
            <div className="p-4 text-muted-foreground text-sm">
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
        <div className="flex max-h-[380px] flex-col gap-4 overflow-y-auto p-4">
            <Accordion type="multiple" defaultValue={["feature-importance"]}>
                <AccordionItem value="budget">
                    <AccordionTrigger className="font-medium text-xs">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span>Budget</span>
                            </TooltipTrigger>
                            <TooltipContent side="right">
                                Monthly rent range for scoring
                            </TooltipContent>
                        </Tooltip>
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="grid grid-cols-2 gap-3 pt-2">
                            <div className="flex flex-col gap-1">
                                <Label className="text-xs">Budget Min</Label>
                                <Input
                                    type="number"
                                    value={config.budgetMin}
                                    onChange={e =>
                                        updateField(
                                            "budgetMin",
                                            Number(e.target.value)
                                        )
                                    }
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <Label className="text-xs">Budget Max</Label>
                                <Input
                                    type="number"
                                    value={config.budgetMax}
                                    onChange={e =>
                                        updateField(
                                            "budgetMax",
                                            Number(e.target.value)
                                        )
                                    }
                                />
                            </div>
                        </div>
                    </AccordionContent>
                </AccordionItem>

                <AccordionItem value="bedrooms-bathrooms">
                    <AccordionTrigger className="font-medium text-xs">
                        Bedrooms & Bathrooms
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="grid grid-cols-2 gap-3 pt-2">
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
                    </AccordionContent>
                </AccordionItem>

                <AccordionItem value="square-footage">
                    <AccordionTrigger className="font-medium text-xs">
                        Square Footage
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="grid grid-cols-2 gap-3 pt-2">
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
                    </AccordionContent>
                </AccordionItem>

                <AccordionItem value="feature-importance">
                    <AccordionTrigger className="font-medium text-xs">
                        Feature Importance
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="flex flex-col gap-3 pt-2">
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
                                            updateField(
                                                key,
                                                value as Importance
                                            )
                                        }
                                    >
                                        <SelectTrigger className="h-7 w-28 text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {importanceOptions().map(opt => (
                                                <SelectItem
                                                    key={opt}
                                                    value={opt}
                                                >
                                                    {importanceLabel(opt)}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            ))}
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>

            <div className="flex flex-col gap-1">
                <Label className="text-xs">POI Radius (miles)</Label>
                <Input
                    type="number"
                    step="0.5"
                    value={config.poiRadiusMiles}
                    onChange={e =>
                        updateField("poiRadiusMiles", Number(e.target.value))
                    }
                />
            </div>

            <div className="flex flex-col gap-1">
                <Label className="text-xs">Commute Destination</Label>
                <Input
                    value={config.commuteDestination}
                    onChange={e =>
                        updateField("commuteDestination", e.target.value)
                    }
                    placeholder="e.g., 350 5th Ave"
                />
            </div>

            <div className="grid grid-cols-2 gap-3">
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
    )
}
