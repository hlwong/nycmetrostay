type SiteHeaderProps = {
    selectedApartment: string
    totalListings: number
}

export function SiteHeader({
    selectedApartment,
    totalListings
}: SiteHeaderProps) {
    return (
        <header className="flex h-(--header-height) shrink-0 items-center border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
            <div className="flex w-full items-center justify-between gap-3 px-4 lg:px-6">
                <div className="space-y-0.5">
                    <div className="text-base font-medium">
                        Apartment search
                    </div>
                    <div className="text-xs text-muted-foreground">
                        {totalListings} listings · selected {selectedApartment}
                    </div>
                </div>

                <div className="hidden" />
            </div>
        </header>
    )
}
