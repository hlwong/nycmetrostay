import type * as React from "react"
import { ScoringConfigPanel } from "@/components/ScoringConfigPanel"
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInput,
    SidebarSeparator
} from "@/components/ui/sidebar"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger
} from "@/components/ui/tooltip"
import type { BedroomFilter, SortFilter } from "@/types"

export type { BedroomFilter, SortFilter }

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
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

function formatCurrency(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

export function AppSidebar({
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
    onSaveFilters,
    ...props
}: AppSidebarProps) {
    return (
        <Sidebar collapsible="icon" variant="floating" {...props}>
            <SidebarHeader>
                <div className="rounded-2xl border border-sidebar-border bg-sidebar-accent/30 p-4">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <div className="font-semibold text-sm">
                                Apartment Desk
                            </div>
                            <kbd className="rounded-md border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
                                ⌘K
                            </kbd>
                        </div>
                        <div className="text-sidebar-foreground/70 text-xs">
                            Filter and score apartments
                        </div>
                    </div>
                </div>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Search</SidebarGroupLabel>
                    <SidebarGroupContent className="flex flex-col gap-3">
                        <Label htmlFor="workspace-search" className="sr-only">
                            Address, neighborhood, or building
                        </Label>
                        <SidebarInput
                            id="workspace-search"
                            name="workspace-search"
                            autoComplete="off"
                            placeholder="Address or building"
                            value={searchQuery}
                            onChange={event =>
                                onSearchQueryChange(event.target.value)
                            }
                        />
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Select
                                    value={sort}
                                    onValueChange={value =>
                                        onSortChange(value as SortFilter)
                                    }
                                >
                                    <SelectTrigger
                                        aria-label="Sort results"
                                        size="sm"
                                        className="w-full"
                                    >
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
                                Sort apartments by score, price, or other
                                dimensions
                            </TooltipContent>
                        </Tooltip>
                    </SidebarGroupContent>
                </SidebarGroup>

                <SidebarSeparator />

                <SidebarGroup>
                    <SidebarGroupLabel>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span>Core filters</span>
                            </TooltipTrigger>
                            <TooltipContent side="right">
                                Filter apartments by bedrooms and price range
                            </TooltipContent>
                        </Tooltip>
                    </SidebarGroupLabel>
                    <SidebarGroupContent className="grid gap-4">
                        <div className="grid gap-2">
                            <Label className="text-sidebar-foreground/60 text-xs uppercase tracking-wide">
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
                                <ToggleGroupItem value="all">
                                    All
                                </ToggleGroupItem>
                                <ToggleGroupItem value="studio">
                                    Studio
                                </ToggleGroupItem>
                                <ToggleGroupItem value="1br">
                                    1BR
                                </ToggleGroupItem>
                                <ToggleGroupItem value="2br">
                                    2BR+
                                </ToggleGroupItem>
                            </ToggleGroup>
                        </div>

                        <div className="grid gap-3">
                            <div className="flex items-center justify-between gap-3">
                                <Label className="text-sidebar-foreground/60 text-xs uppercase tracking-wide">
                                    Cost
                                </Label>
                                <div className="text-sidebar-foreground/70 text-xs">
                                    {formatCurrency(priceRange[0])} -{" "}
                                    {formatCurrency(priceRange[1])}
                                </div>
                            </div>
                            <Slider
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
                    </SidebarGroupContent>
                </SidebarGroup>

                <SidebarSeparator />

                <SidebarGroup>
                    <SidebarGroupLabel className="text-[11px] text-sidebar-foreground/55 uppercase tracking-[0.18em]">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span>Secondary filters</span>
                            </TooltipTrigger>
                            <TooltipContent side="right">
                                Filter by amenities, transit, and exclusions
                            </TooltipContent>
                        </Tooltip>
                    </SidebarGroupLabel>
                    <SidebarGroupContent className="grid gap-2">
                        <Accordion
                            type="multiple"
                            defaultValue={["amenities"]}
                            className="border-0 bg-transparent"
                        >
                            <AccordionItem
                                value="amenities"
                                className="border-sidebar-border/60 border-b data-open:bg-transparent"
                            >
                                <AccordionTrigger className="px-0 py-1.5 font-medium text-[11px] text-sidebar-foreground/70 tracking-wide hover:no-underline">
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
                                                className="flex items-center gap-3 rounded-xl border border-sidebar-border/60 bg-sidebar px-3 py-2 text-sm"
                                            >
                                                <Checkbox
                                                    aria-label={`checkbox, ${label}`}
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
                                                <span>{label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                            <AccordionItem
                                value="transit"
                                className="border-sidebar-border/60 border-b data-open:bg-transparent"
                            >
                                <AccordionTrigger className="px-0 py-1.5 font-medium text-[11px] text-sidebar-foreground/70 tracking-wide hover:no-underline">
                                    Transit
                                </AccordionTrigger>
                                <AccordionContent className="px-0">
                                    <div className="flex flex-col gap-2 pb-4">
                                        {["Under 10 min to subway"].map(
                                            label => (
                                                <div
                                                    key={label}
                                                    className="flex items-center gap-3 rounded-xl border border-sidebar-border/60 bg-sidebar px-3 py-2 text-sm"
                                                >
                                                    <Checkbox
                                                        aria-label={`checkbox, ${label}`}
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
                                                    <span>{label}</span>
                                                </div>
                                            )
                                        )}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                            <AccordionItem
                                value="exclusions"
                                className="border-sidebar-border/60 border-b data-open:bg-transparent"
                            >
                                <AccordionTrigger className="px-0 py-1.5 font-medium text-[11px] text-sidebar-foreground/70 tracking-wide hover:no-underline">
                                    Exclusions
                                </AccordionTrigger>
                                <AccordionContent className="px-0">
                                    <div className="flex flex-col gap-2 pb-4">
                                        {["Walk-ups"].map(label => (
                                            <div
                                                key={label}
                                                className="flex items-center gap-3 rounded-xl border border-sidebar-border/60 bg-sidebar px-3 py-2 text-sm"
                                            >
                                                <Checkbox
                                                    aria-label={`checkbox, ${label}`}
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
                                                <span>{label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    </SidebarGroupContent>
                </SidebarGroup>
                <SidebarSeparator />

                <SidebarGroup>
                    <SidebarGroupLabel className="text-[11px] text-sidebar-foreground/55 uppercase tracking-[0.18em]">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span>Scoring Config</span>
                            </TooltipTrigger>
                            <TooltipContent side="right">
                                Adjust scoring weights and commute preferences
                            </TooltipContent>
                        </Tooltip>
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <ScoringConfigPanel />
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter>
                <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={onSaveFilters}
                >
                    Save filter set
                </Button>
            </SidebarFooter>
        </Sidebar>
    )
}
