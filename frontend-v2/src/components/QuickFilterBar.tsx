import { Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Popover,
    PopoverContent,
    PopoverTrigger
} from "@/components/ui/popover"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { BedroomFilter, SortFilter } from "@/types"

type QuickFilterBarProps = {
    searchQuery: string
    onSearchQueryChange: (value: string) => void
    sort: SortFilter
    onSortChange: (value: SortFilter) => void
    bedrooms: BedroomFilter
    onBedroomsChange: (value: BedroomFilter) => void
    priceRangeBounds: [number, number]
    priceRange: [number, number]
    onPriceRangeChange: (value: [number, number]) => void
    selectedAmenities: string[]
    onAmenityToggle: (value: string, checked: boolean) => void
    selectedTransitFilters: string[]
    onTransitToggle: (value: string, checked: boolean) => void
    selectedExclusionFilters: string[]
    onExclusionToggle: (value: string, checked: boolean) => void
    onSaveFilters: () => void
}

export function QuickFilterBar({
    searchQuery,
    onSearchQueryChange,
    sort,
    onSortChange,
    bedrooms,
    onBedroomsChange,
    priceRangeBounds,
    priceRange,
    onPriceRangeChange,
    selectedAmenities,
    onAmenityToggle,
    selectedTransitFilters,
    onTransitToggle,
    selectedExclusionFilters,
    onExclusionToggle,
    onSaveFilters
}: QuickFilterBarProps) {
    return (
        <div className="flex items-center gap-3 border-b px-4 py-1.5">
            <Input
                placeholder="Search…"
                value={searchQuery}
                onChange={event => onSearchQueryChange(event.target.value)}
                className="max-w-50"
            />
            <Select
                value={sort}
                onValueChange={value => onSortChange(value as SortFilter)}
            >
                <SelectTrigger size="sm" className="min-w-fit">
                    <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="final-score">Final Score</SelectItem>
                    <SelectItem value="search-score">Search Score</SelectItem>
                    <SelectItem value="price-low">
                        Price: low to high
                    </SelectItem>
                    <SelectItem value="price-high">
                        Price: high to low
                    </SelectItem>
                </SelectContent>
            </Select>
            <ToggleGroup
                type="single"
                value={bedrooms}
                onValueChange={value => {
                    if (value) onBedroomsChange(value as BedroomFilter)
                }}
                className="gap-0.5"
                size="sm"
            >
                <ToggleGroupItem value="all" aria-label="All bedrooms">
                    All
                </ToggleGroupItem>
                <ToggleGroupItem value="studio" aria-label="Studio">
                    Studio
                </ToggleGroupItem>
                <ToggleGroupItem value="1br" aria-label="1 bedroom">
                    1BR
                </ToggleGroupItem>
                <ToggleGroupItem value="2br" aria-label="2+ bedrooms">
                    2BR+
                </ToggleGroupItem>
            </ToggleGroup>
            <div className="hidden items-center gap-2 sm:flex">
                <Slider
                    aria-label="Cost range"
                    className="w-40 shrink-0"
                    min={priceRangeBounds[0]}
                    max={priceRangeBounds[1]}
                    step={100}
                    minStepsBetweenThumbs={1}
                    value={priceRange}
                    onValueChange={value => {
                        if (value.length === 2) {
                            const [lo, hi] = value
                            onPriceRangeChange([
                                Math.min(lo, hi),
                                Math.max(lo, hi)
                            ])
                        }
                    }}
                />
                <span className="shrink-0 text-foreground/80 text-xs tabular-nums">
                    ${priceRange[0].toLocaleString()}–
                    {priceRange[1].toLocaleString()}
                </span>
            </div>
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-1.5">
                        <Filter className="size-3.5" />
                        Filters
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    align="end"
                    sideOffset={8}
                    className="w-[360px]"
                >
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                                Amenities
                            </Label>
                            {[
                                "Laundry",
                                "Elevator",
                                "Doorman",
                                "Dishwasher"
                            ].map(label => (
                                <div
                                    key={label}
                                    className="flex items-center gap-3 rounded-xl border px-3 py-2 text-sm"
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
                        <div className="flex flex-col gap-2">
                            <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                                Transit
                            </Label>
                            {["Under 10 min to subway"].map(label => (
                                <div
                                    key={label}
                                    className="flex items-center gap-3 rounded-xl border px-3 py-2 text-sm"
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
                        <div className="flex flex-col gap-2">
                            <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                                Exclusions
                            </Label>
                            {["Walk-ups"].map(label => (
                                <div
                                    key={label}
                                    className="flex items-center gap-3 rounded-xl border px-3 py-2 text-sm"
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
                        <Button
                            variant="outline"
                            size="sm"
                            className="w-full"
                            onClick={onSaveFilters}
                        >
                            Save filter set
                        </Button>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    )
}
