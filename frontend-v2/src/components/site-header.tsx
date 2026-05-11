type SiteHeaderProps = {
    totalListings: number
}

export function SiteHeader({ totalListings }: SiteHeaderProps) {
    return (
        <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear">
            <div className="flex w-full items-center gap-1 px-4 sm:gap-2 lg:px-6">
                <div className="space-y-0.5">
                    <div className="font-medium text-base">
                        Apartment search
                    </div>
                    <div className="text-muted-foreground text-xs">
                        {totalListings} listings
                    </div>
                </div>
            </div>
        </header>
    )
}
