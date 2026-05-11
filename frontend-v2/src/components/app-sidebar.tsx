import { Building2, Filter, SlidersHorizontal } from "lucide-react"
import type * as React from "react"
import { FilterPopover } from "@/components/FilterPopover"
import { ScoringConfigPanel } from "@/components/ScoringConfigPanel"
import { Badge } from "@/components/ui/badge"
import {
    Popover,
    PopoverContent,
    PopoverTrigger
} from "@/components/ui/popover"
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem
} from "@/components/ui/sidebar"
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
    cacheAvailable?: boolean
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
    cacheAvailable,
    ...props
}: AppSidebarProps) {
    return (
        <Sidebar collapsible="icon" variant="floating" {...props}>
            <SidebarHeader>
                <div className="flex items-center gap-2 px-2 py-3">
                    <Building2 className="size-5 shrink-0" />
                    <span className="truncate font-semibold text-sm group-data-[collapsible=icon]:hidden">
                        NYCMetroStay
                    </span>
                </div>
            </SidebarHeader>
            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Navigation</SidebarGroupLabel>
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
                                        className="max-h-[80vh] w-[360px] overflow-y-auto"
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
                                        className="max-h-[80vh] w-[360px] overflow-y-auto"
                                    >
                                        <ScoringConfigPanel />
                                    </PopoverContent>
                                </Popover>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
            <SidebarFooter>
                <div className="flex items-center gap-2 px-2 py-2 group-data-[collapsible=icon]:hidden">
                    <div className="flex flex-1 items-center gap-2">
                        <span className="truncate font-medium text-xs">
                            Local Cache
                        </span>
                        {cacheAvailable ? (
                            <Badge
                                variant="default"
                                className="shrink-0 bg-emerald-500 text-[10px] text-white"
                            >
                                Enabled
                            </Badge>
                        ) : (
                            <Badge
                                variant="default"
                                className="shrink-0 bg-amber-500 text-[10px] text-white"
                            >
                                Disabled
                            </Badge>
                        )}
                    </div>
                </div>
            </SidebarFooter>
        </Sidebar>
    )
}
