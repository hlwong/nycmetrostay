import { Building2, SlidersHorizontal } from "lucide-react"
import type * as React from "react"
import { ScoringConfigPanel } from "@/components/ScoringConfigPanel"
import { Badge } from "@/components/ui/badge"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger
} from "@/components/ui/sheet"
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

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
    cacheAvailable?: boolean
    onApplyScoring?: () => void
}

export function AppSidebar({
    cacheAvailable,
    onApplyScoring,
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
                    <SidebarGroupLabel>Settings</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <Sheet>
                                    <SheetTrigger asChild>
                                        <SidebarMenuButton tooltip="Scoring">
                                            <SlidersHorizontal />
                                            <span>Scoring</span>
                                        </SidebarMenuButton>
                                    </SheetTrigger>
                                    <SheetContent
                                        side="right"
                                        className="flex min-w-[400px] flex-col sm:min-w-[480px]"
                                    >
                                        <SheetHeader className="border-b px-6 py-5">
                                            <SheetTitle>
                                                Scoring Configuration
                                            </SheetTitle>
                                            <SheetDescription>
                                                Adjust weights and preferences
                                                for apartment scoring.
                                            </SheetDescription>
                                        </SheetHeader>
                                        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                                            <ScoringConfigPanel
                                                onApplied={onApplyScoring}
                                            />
                                        </div>
                                    </SheetContent>
                                </Sheet>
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
