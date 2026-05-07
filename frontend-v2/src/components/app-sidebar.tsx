import type * as React from "react"
import { ScoringConfigPanel } from "@/components/ScoringConfigPanel"
import { FilterPopover } from "@/components/FilterPopover"
import {
    Popover,
    PopoverContent,
    PopoverTrigger
} from "@/components/ui/popover"
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem
} from "@/components/ui/sidebar"
import type { BedroomFilter, SortFilter } from "@/types"
import { Filter, SlidersHorizontal } from "lucide-react"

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
            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <SidebarMenuButton tooltip="Filters">
                                            <Filter />
                                            <span>Filters</span>
                                        </SidebarMenuButton>
                                    </PopoverTrigger>
                                    <PopoverContent
                                        side="right"
                                        align="start"
                                        sideOffset={8}
                                        className="w-[360px] max-h-[80vh] overflow-y-auto"
                                    >
                                        <FilterPopover
                                            searchQuery={searchQuery}
                                            onSearchQueryChange={
                                                onSearchQueryChange
                                            }
                                            bedrooms={bedrooms}
                                            onBedroomsChange={onBedroomsChange}
                                            priceRangeBounds={priceRangeBounds}
                                            priceRange={priceRange}
                                            onPriceRangeChange={
                                                onPriceRangeChange
                                            }
                                            sort={sort}
                                            onSortChange={onSortChange}
                                            selectedAmenities={
                                                selectedAmenities
                                            }
                                            onAmenityToggle={onAmenityToggle}
                                            selectedTransitFilters={
                                                selectedTransitFilters
                                            }
                                            onTransitToggle={onTransitToggle}
                                            selectedExclusionFilters={
                                                selectedExclusionFilters
                                            }
                                            onExclusionToggle={
                                                onExclusionToggle
                                            }
                                            onSaveFilters={onSaveFilters}
                                        />
                                    </PopoverContent>
                                </Popover>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <SidebarMenuButton tooltip="Scoring">
                                            <SlidersHorizontal />
                                            <span>Scoring</span>
                                        </SidebarMenuButton>
                                    </PopoverTrigger>
                                    <PopoverContent
                                        side="right"
                                        align="start"
                                        sideOffset={8}
                                        className="w-[360px] max-h-[80vh] overflow-y-auto"
                                    >
                                        <ScoringConfigPanel />
                                    </PopoverContent>
                                </Popover>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    )
}
