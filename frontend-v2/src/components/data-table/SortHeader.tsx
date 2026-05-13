import {
    ArrowDownIcon,
    ArrowUpIcon,
    CaretUpDownIcon
} from "@phosphor-icons/react"
import { TableHead } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import type React from "react"

interface SortHeaderProps {
    column: {
        getIsSorted: () => false | "asc" | "desc"
        toggleSorting: (desc?: boolean) => void
    }
    children: React.ReactNode
    className?: string
}

export function SortHeader({ column, children, className }: SortHeaderProps) {
    const sorted = column.getIsSorted()
    const ariaSort =
        sorted === "asc"
            ? "ascending"
            : sorted === "desc"
              ? "descending"
              : "none"
    return (
        <TableHead
            className={cn("cursor-pointer select-none", className)}
            onClick={() => column.toggleSorting(sorted === "asc")}
            aria-sort={ariaSort}
        >
            <div className="flex items-center gap-1">
                {children}
                {sorted === "asc" ? (
                    <ArrowUpIcon className="size-3" weight="bold" />
                ) : sorted === "desc" ? (
                    <ArrowDownIcon className="size-3" weight="bold" />
                ) : (
                    <CaretUpDownIcon className="size-3 text-muted-foreground/60" />
                )}
            </div>
        </TableHead>
    )
}
