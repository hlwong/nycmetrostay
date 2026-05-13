import {
    BarbellIcon,
    BasketIcon,
    BookOpenIcon,
    BusIcon,
    CaretDownIcon,
    CoffeeIcon,
    ForkKnifeIcon,
    HeartbeatIcon,
    MartiniIcon,
    PillIcon,
    ShoppingCartIcon,
    StorefrontIcon,
    TrainSimpleIcon,
    TreeEvergreenIcon
} from "@phosphor-icons/react"
import type React from "react"
import { useState } from "react"
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger
} from "@/components/ui/collapsible"

const POI_COLORS: Record<string, string> = {
    subway: "#3b82f6",
    transit: "#3b82f6",
    train: "#3b82f6",
    bus: "#3b82f6",
    dining: "#f97316",
    restaurant: "#f97316",
    coffee: "#f97316",
    bar: "#f97316",
    shopping: "#a855f7",
    supermarket: "#a855f7",
    grocery: "#a855f7",
    bodega: "#a855f7",
    pharmacy: "#06b6d4",
    park: "#22c55e",
    parks: "#22c55e",
    gym: "#ef4444",
    tennis: "#ef4444",
    library: "#22c55e",
    museum: "#a855f7",
    bookstore: "#a855f7",
    airport: "#a855f7",
    hospital: "#ef4444",
    healthcare: "#ef4444"
}

type LegendItem = {
    key: string
    label: string
    color: string
    Icon: React.ElementType
}

const LEGEND_ITEMS: LegendItem[] = [
    {
        key: "subway",
        label: "Subway",
        color: POI_COLORS.subway,
        Icon: TrainSimpleIcon
    },
    {
        key: "bus",
        label: "Bus",
        color: POI_COLORS.bus,
        Icon: BusIcon
    },
    {
        key: "restaurant",
        label: "Restaurant",
        color: POI_COLORS.restaurant,
        Icon: ForkKnifeIcon
    },
    {
        key: "coffee",
        label: "Coffee",
        color: POI_COLORS.coffee,
        Icon: CoffeeIcon
    },
    {
        key: "bar",
        label: "Bar",
        color: POI_COLORS.bar,
        Icon: MartiniIcon
    },
    {
        key: "grocery",
        label: "Grocery",
        color: POI_COLORS.grocery,
        Icon: BasketIcon
    },
    {
        key: "bodega",
        label: "Bodega",
        color: POI_COLORS.bodega,
        Icon: StorefrontIcon
    },
    {
        key: "shopping",
        label: "Shopping",
        color: POI_COLORS.shopping,
        Icon: ShoppingCartIcon
    },
    {
        key: "parks",
        label: "Parks",
        color: POI_COLORS.parks,
        Icon: TreeEvergreenIcon
    },
    {
        key: "gym",
        label: "Gym",
        color: POI_COLORS.gym,
        Icon: BarbellIcon
    },
    {
        key: "healthcare",
        label: "Healthcare",
        color: POI_COLORS.healthcare,
        Icon: HeartbeatIcon
    },
    {
        key: "pharmacy",
        label: "Pharmacy",
        color: POI_COLORS.pharmacy,
        Icon: PillIcon
    },
    {
        key: "library",
        label: "Library",
        color: POI_COLORS.library,
        Icon: BookOpenIcon
    }
]

export function POILegend() {
    const [open, setOpen] = useState(false)

    return (
        <Collapsible open={open} onOpenChange={setOpen}>
            <div className="flex flex-col gap-1">
                <CollapsibleTrigger asChild>
                    <button
                        type="button"
                        className="flex items-center gap-1 rounded-md bg-popover/90 px-2 py-1 text-xs shadow-sm backdrop-blur-sm transition-colors hover:bg-popover"
                        aria-label={open ? "Collapse legend" : "Expand legend"}
                    >
                        <span className="text-foreground/70">Legend</span>
                        <CaretDownIcon
                            className="size-3 text-muted-foreground transition-transform duration-200"
                            style={{
                                transform: open
                                    ? "rotate(180deg)"
                                    : "rotate(0deg)"
                            }}
                        />
                    </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
                    <div className="flex flex-col gap-1 rounded-md bg-popover/90 p-2 text-sm shadow-sm backdrop-blur-sm">
                        {LEGEND_ITEMS.map(item => (
                            <div
                                key={item.key}
                                className="flex items-center gap-1.5"
                            >
                                <item.Icon
                                    className="size-5 shrink-0"
                                    style={{ color: item.color }}
                                    weight="fill"
                                />
                                <span className="text-foreground/70 leading-none">
                                    {item.label}
                                </span>
                            </div>
                        ))}
                    </div>
                </CollapsibleContent>
            </div>
        </Collapsible>
    )
}
