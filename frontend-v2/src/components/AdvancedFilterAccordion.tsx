import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"

type AdvancedFilterAccordionProps = {
    selectedAmenities: string[]
    onAmenityToggle: (value: string, checked: boolean) => void
    selectedTransitFilters: string[]
    onTransitToggle: (value: string, checked: boolean) => void
    selectedExclusionFilters: string[]
    onExclusionToggle: (value: string, checked: boolean) => void
    onSaveFilters: () => void
}

export function AdvancedFilterAccordion({
    selectedAmenities,
    onAmenityToggle,
    selectedTransitFilters,
    onTransitToggle,
    selectedExclusionFilters,
    onExclusionToggle,
    onSaveFilters
}: AdvancedFilterAccordionProps) {
    return (
        <div className="flex flex-col gap-4">
            <Accordion
                type="multiple"
                defaultValue={["amenities"]}
                className="border-0 bg-transparent"
            >
                <AccordionItem
                    value="amenities"
                    className="border-border/60 border-b data-open:bg-transparent"
                >
                    <AccordionTrigger className="px-0 py-1.5 font-medium text-[11px] text-muted-foreground tracking-wide hover:no-underline">
                        Amenities
                    </AccordionTrigger>
                    <AccordionContent className="px-0">
                        <div className="flex flex-col gap-2 pb-4">
                            {[
                                "Laundry",
                                "Elevator",
                                "Doorman",
                                "Dishwasher"
                            ].map(label => (
                                <div
                                    key={label}
                                    className="flex items-center gap-3 rounded-xl border-border/60 bg-muted/30 px-3 py-2 text-sm"
                                >
                                    <Checkbox
                                        id={`amenity-${label.toLowerCase()}`}
                                        checked={selectedAmenities.includes(
                                            label
                                        )}
                                        onCheckedChange={checked =>
                                            onAmenityToggle(
                                                label,
                                                checked === true
                                            )
                                        }
                                    />
                                    <Label
                                        htmlFor={`amenity-${label.toLowerCase()}`}
                                    >
                                        {label}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem
                    value="transit"
                    className="border-border/60 border-b data-open:bg-transparent"
                >
                    <AccordionTrigger className="px-0 py-1.5 font-medium text-[11px] text-muted-foreground tracking-wide hover:no-underline">
                        Transit
                    </AccordionTrigger>
                    <AccordionContent className="px-0">
                        <div className="flex flex-col gap-2 pb-4">
                            {["Under 10 min to subway"].map(label => (
                                <div
                                    key={label}
                                    className="flex items-center gap-3 rounded-xl border-border/60 bg-muted/30 px-3 py-2 text-sm"
                                >
                                    <Checkbox
                                        id={`transit-${label.toLowerCase().replace(/ /g, "-")}`}
                                        checked={selectedTransitFilters.includes(
                                            label
                                        )}
                                        onCheckedChange={checked =>
                                            onTransitToggle(
                                                label,
                                                checked === true
                                            )
                                        }
                                    />
                                    <Label
                                        htmlFor={`transit-${label.toLowerCase().replace(/ /g, "-")}`}
                                    >
                                        {label}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem
                    value="exclusions"
                    className="border-border/60 border-b data-open:bg-transparent"
                >
                    <AccordionTrigger className="px-0 py-1.5 font-medium text-[11px] text-muted-foreground tracking-wide hover:no-underline">
                        Exclusions
                    </AccordionTrigger>
                    <AccordionContent className="px-0">
                        <div className="flex flex-col gap-2 pb-4">
                            {["Walk-ups"].map(label => (
                                <div
                                    key={label}
                                    className="flex items-center gap-3 rounded-xl border-border/60 bg-muted/30 px-3 py-2 text-sm"
                                >
                                    <Checkbox
                                        id={`exclusion-${label.toLowerCase().replace(/ /g, "-")}`}
                                        checked={selectedExclusionFilters.includes(
                                            label
                                        )}
                                        onCheckedChange={checked =>
                                            onExclusionToggle(
                                                label,
                                                checked === true
                                            )
                                        }
                                    />
                                    <Label
                                        htmlFor={`exclusion-${label.toLowerCase().replace(/ /g, "-")}`}
                                    >
                                        {label}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>

            <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={onSaveFilters}
            >
                Save filter set
            </Button>
        </div>
    )
}
