import { Filter, SlidersHorizontal } from "lucide-react"
import { AdvancedFilterAccordion } from "@/components/AdvancedFilterAccordion"
import { ScoringConfigPanel } from "@/components/ScoringConfigPanel"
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
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger
} from "@/components/ui/tooltip"
import type { BedroomFilter, SortFilter } from "@/types"

type InlineFilterBarProps = {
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

export function InlineFilterBar({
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
}: InlineFilterBarProps) {
    return (
        <div className="flex flex-wrap items-center gap-3 border-b px-6 py-3">
            {/* Search */}
            <div className="min-w-[160px] flex-1">
                <Input
                    placeholder="Address, neighborhood, or building"
                    value={searchQuery}
                    onChange={event => onSearchQueryChange(event.target.value)}
                />
            </div>

            {/* Sort */}
            <Select
                value={sort}
                onValueChange={value => onSortChange(value as SortFilter)}
            >
                <SelectTrigger size="sm" className="w-36">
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

            {/* Bedrooms */}
            <ToggleGroup
                type="single"
                value={bedrooms}
                onValueChange={value => {
                    if (value) {
                        onBedroomsChange(value as BedroomFilter)
                    }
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
                <ToggleGroupItem value="2br" aria-label="2 or more bedrooms">
                    2BR+
                </ToggleGroupItem>
            </ToggleGroup>

            {/* Price range */}
            <div className="hidden min-w-[120px] flex-col sm:flex">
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
                <div className="text-[10px] text-muted-foreground">
                    ${priceRange[0].toLocaleString()} – $
                    {priceRange[1].toLocaleString()}
                </div>
            </div>

            {/* More filters popover */}
            <Popover>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2.5 py-1.5 text-muted-foreground text-xs hover:bg-muted/50 hover:text-foreground"
                        title="More filters"
                    >
                        <Filter className="size-3.5" />
                        <span className="hidden sm:inline">More</span>
                    </button>
                </PopoverTrigger>
                <PopoverContent
                    align="end"
                    sideOffset={8}
                    className="max-h-[80vh] w-[360px] overflow-y-auto"
                >
                    <div className="space-y-2">
                        <Label className="font-medium text-xs">
                            More filters
                        </Label>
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
                </PopoverContent>
            </Popover>

            {/* Scoring popover */}
            <Tooltip>
                <TooltipTrigger asChild>
                    <Popover>
                        <PopoverTrigger asChild>
                            <button
                                type="button"
                                className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2.5 py-1.5 text-muted-foreground text-xs hover:bg-muted/50 hover:text-foreground"
                                title="Scoring"
                            >
                                <SlidersHorizontal className="size-3.5" />
                                <span className="hidden sm:inline">
                                    Scoring
                                </span>
                            </button>
                        </PopoverTrigger>
                        <PopoverContent
                            align="end"
                            sideOffset={8}
                            className="max-h-[80vh] w-[360px] overflow-y-auto"
                        >
                            <ScoringConfigPanel />
                        </PopoverContent>
                    </Popover>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                    Configure scoring weights
                </TooltipContent>
            </Tooltip>
        </div>
    )
}
