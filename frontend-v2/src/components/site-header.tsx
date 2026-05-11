import { HelpPopover } from "@/components/HelpPopover"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

type SiteHeaderProps = object

export function SiteHeader(_props: SiteHeaderProps) {
    return (
        <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
            <div className="flex w-full items-center gap-1 px-4 sm:gap-2 lg:px-6">
                <SidebarTrigger className="-ml-1" />
                <Separator
                    orientation="vertical"
                    className="h-6 data-[orientation=vertical]:h-4"
                />
                <div className="font-medium text-base">Apartment search</div>
                <div className="ml-auto">
                    <HelpPopover />
                </div>
            </div>
        </header>
    )
}
