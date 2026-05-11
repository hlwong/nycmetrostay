import { Input } from "@/components/ui/input"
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
    onPriceRangeChange
}: QuickFilterBarProps) {
    return (
        <div className="flex items-center gap-3 border-b px-4 py-1.5">
            <Input
                placeholder="Search…"
                value={searchQuery}
                onChange={event => onSearchQueryChange(event.target.value)}
                className="max-w-[200px]"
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
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className="hidden flex-1 flex-col justify-center px-4 sm:flex">
                        <Slider
                            aria-label="Cost range"
                            min={priceRangeBounds[0]}
                            max={priceRangeBounds[1]}
                            step={100}
                            value={priceRange}
                            onValueChange={value => {
                                if (value.length === 2)
                                    onPriceRangeChange([value[0], value[1]])
                            }}
                        />
                        <div className="text-center text-foreground/80 text-xs">
                            ${priceRange[0].toLocaleString()}–
                            {priceRange[1].toLocaleString()}
                        </div>
                    </div>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                    ${priceRange[0].toLocaleString()} – $
                    {priceRange[1].toLocaleString()}
                </TooltipContent>
            </Tooltip>
        </div>
    )
}
