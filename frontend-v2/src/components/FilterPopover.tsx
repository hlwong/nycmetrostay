import { AdvancedFilterAccordion } from "@/components/AdvancedFilterAccordion"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger
} from "@/components/ui/tooltip"
import type { BedroomFilter, SortFilter } from "@/types"

type FilterPopoverProps = {
    searchQuery: string
    onSearchQueryChange: (value: string) => void
    bedrooms: BedroomFilter
    onBedroomsChange: (value: BedroomFilter) => void
    priceRangeBounds: [number, number]
    priceRange: [number, number]
    onPriceRangeChange: (value: [number, number]) => void
    sort: SortFilter
    onSortChange: (value: SortFilter) => void
    selectedAmenities: string[]
    onAmenityToggle: (value: string, checked: boolean) => void
    selectedTransitFilters: string[]
    onTransitToggle: (value: string, checked: boolean) => void
    selectedExclusionFilters: string[]
    onExclusionToggle: (value: string, checked: boolean) => void
    onSaveFilters: () => void
}

const rentFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
})
function formatCurrency(value: number) {
    return rentFormatter.format(value)
}

export function FilterPopover({
    searchQuery,
    onSearchQueryChange,
    bedrooms,
    onBedroomsChange,
    priceRangeBounds,
    priceRange,
    onPriceRangeChange,
    sort,
    onSortChange,
    selectedAmenities,
    onAmenityToggle,
    selectedTransitFilters,
    onTransitToggle,
    selectedExclusionFilters,
    onExclusionToggle,
    onSaveFilters
}: FilterPopoverProps) {
    return (
        <div className="flex flex-col gap-4">
            {/* Search */}
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="filter-search" className="font-medium text-xs">
                    Search
                </Label>
                <Input
                    id="filter-search"
                    placeholder="Address, neighborhood, or building"
                    value={searchQuery}
                    onChange={event => onSearchQueryChange(event.target.value)}
                />
            </div>

            {/* Sort */}
            <div className="flex flex-col gap-1.5">
                <Label className="font-medium text-xs">Sort</Label>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Select
                            value={sort}
                            onValueChange={value =>
                                onSortChange(value as SortFilter)
                            }
                        >
                            <SelectTrigger size="sm" className="w-full">
                                <SelectValue placeholder="Sort results" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectLabel>Sort</SelectLabel>
                                    <SelectItem value="final-score">
                                        Final Score
                                    </SelectItem>
                                    <SelectItem value="search-score">
                                        Search Score
                                    </SelectItem>
                                    <SelectItem value="price-low">
                                        Price: low to high
                                    </SelectItem>
                                    <SelectItem value="price-high">
                                        Price: high to low
                                    </SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                        Sort apartments by score, price, or other dimensions
                    </TooltipContent>
                </Tooltip>
            </div>

            <hr className="border-border/60" />

            {/* Bedrooms */}
            <div className="flex flex-col gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Bedrooms
                </Label>
                <ToggleGroup
                    type="single"
                    value={bedrooms}
                    onValueChange={value => {
                        if (value) {
                            onBedroomsChange(value as BedroomFilter)
                        }
                    }}
                    className="justify-start"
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
                    <ToggleGroupItem
                        value="2br"
                        aria-label="2 or more bedrooms"
                    >
                        2BR+
                    </ToggleGroupItem>
                </ToggleGroup>
            </div>

            {/* Cost */}
            <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                    <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                        Cost
                    </Label>
                    <div className="text-muted-foreground text-xs">
                        {formatCurrency(priceRange[0])} -{" "}
                        {formatCurrency(priceRange[1])}
                    </div>
                </div>
                <Slider
                    aria-label="Cost range"
                    min={priceRangeBounds[0]}
                    max={priceRangeBounds[1]}
                    step={100}
                    value={priceRange}
                    onValueChange={value => {
                        if (value.length === 2) {
                            onPriceRangeChange([value[0], value[1]])
                        }
                    }}
                />
            </div>

            <hr className="border-border/60" />

            {/* Advanced filters */}
            <AdvancedFilterAccordion
                selectedAmenities={selectedAmenities}
                onAmenityToggle={onAmenityToggle}
                selectedTransitFilters={selectedTransitFilters}
                onTransitToggle={onTransitToggle}
                selectedExclusionFilters={selectedExclusionFilters}
                onExclusionToggle={onExclusionToggle}
                onSaveFilters={onSaveFilters}
            />
        </div>
    )
}
