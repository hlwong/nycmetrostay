import {
    AirplaneIcon,
    BarbellIcon,
    BasketIcon,
    BookOpenIcon,
    BuildingIcon,
    BusIcon,
    CoffeeIcon,
    ForkKnifeIcon,
    HeartbeatIcon,
    MartiniIcon,
    PillIcon,
    ShoppingCartIcon,
    StorefrontIcon,
    TennisBallIcon,
    TrainIcon,
    TrainSimpleIcon,
    TreeEvergreenIcon
} from "@phosphor-icons/react"
import type React from "react"

export const POI_COLORS: Record<string, string> = {
    transit: "#3b82f6",
    subway: "#3b82f6",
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
    parks: "#22c55e",
    park: "#22c55e",
    library: "#22c55e",
    museum: "#22c55e",
    bookstore: "#a855f7",
    gym: "#ef4444",
    tennis: "#ef4444",
    healthcare: "#ef4444",
    hospital: "#ef4444",
    airport: "#a855f7"
}

export const CATEGORY_LABELS: Record<string, string> = {
    transit: "Transit",
    subway: "Transit",
    train: "Transit",
    bus: "Transit",
    dining: "Dining",
    restaurant: "Dining",
    shopping: "Shopping",
    supermarket: "Shopping",
    parks: "Parks",
    park: "Parks",
    healthcare: "Health",
    hospital: "Health",
    pharmacy: "Pharmacy"
}

export const POI_ICONS: Record<string, React.ElementType> = {
    transit: TrainSimpleIcon,
    subway: TrainSimpleIcon,
    train: TrainIcon,
    bus: BusIcon,
    dining: ForkKnifeIcon,
    restaurant: ForkKnifeIcon,
    coffee: CoffeeIcon,
    bar: MartiniIcon,
    shopping: ShoppingCartIcon,
    supermarket: ShoppingCartIcon,
    grocery: BasketIcon,
    bodega: StorefrontIcon,
    pharmacy: PillIcon,
    parks: TreeEvergreenIcon,
    park: TreeEvergreenIcon,
    gym: BarbellIcon,
    tennis: TennisBallIcon,
    library: BookOpenIcon,
    museum: BuildingIcon,
    bookstore: BookOpenIcon,
    airport: AirplaneIcon,
    healthcare: HeartbeatIcon,
    hospital: HeartbeatIcon
}

export function getPOIColor(type: string): string {
    return POI_COLORS[type] ?? "#6b7280"
}
