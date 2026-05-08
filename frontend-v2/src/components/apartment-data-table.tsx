import {
    ArrowCounterClockwise,
    ArrowDown,
    ArrowsInSimpleIcon,
    ArrowsOutSimpleIcon,
    ArrowUp,
    CaretUpDown,
    PencilSimpleIcon,
    PlusIcon
} from "@phosphor-icons/react"
import { Columns } from "lucide-react"
import {
    type ColumnDef,
    flexRender,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    type OnChangeFn,
    type PaginationState,
    type Row,
    type SortingState,
    useReactTable
} from "@tanstack/react-table"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import { refreshApartment, refreshBatch } from "@/api/client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger
} from "@/components/ui/collapsible"
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import type { Apartment, WorkflowStatus } from "@/types"

function formatRent(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

function formatBedrooms(bedrooms: number): string {
    if (bedrooms === 0) return "Studio"
    if (bedrooms === 1) return "1BR"
    return `${bedrooms}BR`
}

function formatTransit(apartment: Apartment): string {
    const subway = apartment.computed?.nearestSubwayMinutes
    const commute = apartment.computed?.commuteMinutes
    if (subway != null && commute != null) {
        return `${subway}m subway / ${commute}m commute`
    }
    if (subway != null) return `${subway}m subway`
    if (commute != null) return `${commute}m commute`
    return "—"
}

function extractBorough(addressNormalized: string): string {
    const boroughs = [
        "Manhattan",
        "Brooklyn",
        "Queens",
        "Bronx",
        "Staten Island"
    ]
    for (const b of boroughs) {
        if (addressNormalized?.includes(b)) return b
    }
    return ""
}

const WORKFLOW_BADGE: Record<
    WorkflowStatus,
    { label: string; variant: "default" | "secondary" | "outline" }
> = {
    new: { label: "New", variant: "outline" },
    maybe: { label: "Maybe", variant: "secondary" },
    toured: { label: "Toured", variant: "secondary" },
    shortlist: { label: "Shortlist", variant: "default" },
    rejected: { label: "Rejected", variant: "outline" }
}

import { getStatusBadgeVariant } from "@/lib/status-utils"
import { limitCompareSelection } from "@/utils/compare"

function SortHeader({
    column,
    children,
    className
}: {
    column: {
        getIsSorted: () => false | "asc" | "desc"
        toggleSorting: (desc?: boolean) => void
    }
    children: React.ReactNode
    className?: string
}) {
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
                    <ArrowUp className="size-3" weight="bold" />
                ) : sorted === "desc" ? (
                    <ArrowDown className="size-3" weight="bold" />
                ) : (
                    <CaretUpDown className="size-3 text-muted-foreground/40" />
                )}
            </div>
        </TableHead>
    )
}

export function ApartmentDataTable({
    data,
    selectedId,
    compareSelectedIds,
    onCompareSelectedIdsChange,
    onSelect,
    onCompare: _onCompare,
    canCompare: _canCompare,
    onAddApartment,
    onEditApartment,
    canEditApartment,
    onOpenDetails,
    dockOpen,
    onCollapse,
    pagination,
    onPaginationChange
}: {
    data: Apartment[]
    selectedId: number | null
    compareSelectedIds: number[]
    onCompareSelectedIdsChange: (ids: number[]) => void
    onSelect: (id: number) => void
    onCompare: () => void
    canCompare: boolean
    onAddApartment: (trigger?: HTMLElement) => void
    onEditApartment: (trigger?: HTMLElement) => void
    canEditApartment: boolean
    onOpenDetails: (id: number) => void
    dockOpen: boolean
    onCollapse?: () => void
    pagination?: {
        pageIndex: number
        pageSize: number
    }
    onPaginationChange?: OnChangeFn<PaginationState>
}) {
    const [sorting, setSorting] = useState<SortingState>([])
    const [columnVisibility, setColumnVisibility] = useState<
        Record<string, boolean>
    >({})
    const [refreshingIds, setRefreshingIds] = useState<Set<number>>(new Set())

    const columns = useMemo<ColumnDef<Apartment>[]>(
        () => [
            {
                id: "select",
                header: () => {
                    const allowSelectAll = data.length <= 3
                    const allChecked =
                        allowSelectAll &&
                        compareSelectedIds.length === data.length
                    const someChecked =
                        allowSelectAll &&
                        compareSelectedIds.length > 0 &&
                        !allChecked

                    return allowSelectAll ? (
                        <Checkbox
                            aria-label="Select all apartments for compare"
                            checked={
                                allChecked
                                    ? true
                                    : someChecked
                                      ? "indeterminate"
                                      : false
                            }
                            onCheckedChange={checked => {
                                onCompareSelectedIdsChange(
                                    checked
                                        ? limitCompareSelection(
                                              data.map(a => a.id)
                                          )
                                        : []
                                )
                            }}
                        />
                    ) : (
                        <span className="text-muted-foreground text-xs uppercase tracking-wide">
                            Compare
                        </span>
                    )
                },
                cell: ({ row }) => {
                    const checked = compareSelectedIds.includes(row.original.id)
                    return (
                        <Checkbox
                            aria-label={`Select ${row.original.addressInput} for compare`}
                            checked={checked}
                            onCheckedChange={nextChecked => {
                                onCompareSelectedIdsChange(
                                    nextChecked
                                        ? limitCompareSelection([
                                              ...compareSelectedIds,
                                              row.original.id
                                          ])
                                        : compareSelectedIds.filter(
                                              id => id !== row.original.id
                                          )
                                )
                            }}
                        />
                    )
                }
            },
            {
                id: "actions",
                header: () => (
                    <Button
                        variant="ghost"
                        size="xs"
                        className="h-6 w-6 p-0"
                        title="Refresh all visible"
                        onClick={async () => {
                            const ids = data.map(a => a.id)
                            if (ids.length === 0) return
                            ids.forEach(id => {
                                setRefreshingIds(prev => new Set(prev).add(id))
                            })
                            try {
                                await refreshBatch(ids, [
                                    "vendor",
                                    "geocode",
                                    "commute",
                                    "subway",
                                    "poi"
                                ])
                                toast.success(
                                    `Refreshed ${ids.length} apartment${ids.length !== 1 ? "s" : ""}`
                                )
                            } catch {
                                toast.error("Batch refresh failed")
                            } finally {
                                setRefreshingIds(new Set())
                            }
                        }}
                    >
                        <ArrowCounterClockwise className="size-3" />
                    </Button>
                ),
                cell: ({ row }) => {
                    const isRefreshing = refreshingIds.has(row.original.id)
                    return (
                        <Button
                            variant="ghost"
                            size="xs"
                            className="h-6 w-6 p-0"
                            disabled={isRefreshing}
                            title="Refresh apartment"
                            onClick={async e => {
                                e.stopPropagation()
                                const id = row.original.id
                                setRefreshingIds(prev => new Set(prev).add(id))
                                try {
                                    await refreshApartment(id, [
                                        "vendor",
                                        "geocode",
                                        "commute",
                                        "subway",
                                        "poi"
                                    ])
                                    toast.success("Apartment refreshed")
                                } catch {
                                    toast.error("Refresh failed")
                                } finally {
                                    setRefreshingIds(prev => {
                                        const next = new Set(prev)
                                        next.delete(id)
                                        return next
                                    })
                                }
                            }}
                        >
                            <ArrowCounterClockwise
                                className={cn(
                                    "size-3",
                                    isRefreshing && "animate-spin"
                                )}
                            />
                        </Button>
                    )
                }
            },
            {
                accessorKey: "addressInput",
                header: "Apartment",
                enableSorting: false,
                cell: ({ row }) => {
                    const borough = extractBorough(
                        row.original.addressNormalized
                    )
                    return (
                        <div className="space-y-1">
                            <div className="font-medium">
                                {row.original.addressInput}
                            </div>
                            {borough && (
                                <div className="text-muted-foreground text-xs">
                                    {borough}
                                </div>
                            )}
                        </div>
                    )
                }
            },
            {
                accessorKey: "workflowStatus",
                header: "Status",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) =>
                    rowA.original.workflowStatus.localeCompare(
                        rowB.original.workflowStatus
                    ),
                cell: ({ row }) => {
                    const badge = WORKFLOW_BADGE[row.original.workflowStatus]
                    return (
                        <Badge
                            variant={getStatusBadgeVariant(
                                row.original.workflowStatus
                            )}
                        >
                            {badge.label}
                        </Badge>
                    )
                }
            },
            {
                accessorKey: "rent",
                header: "Rent",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) =>
                    rowA.original.rent - rowB.original.rent,
                cell: ({ row }) => formatRent(row.original.rent)
            },
            {
                accessorKey: "bedrooms",
                header: "Beds",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) =>
                    rowA.original.bedrooms - rowB.original.bedrooms,
                cell: ({ row }) => formatBedrooms(row.original.bedrooms)
            },
            {
                accessorKey: "bathrooms",
                header: "Baths",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) =>
                    rowA.original.bathrooms - rowB.original.bathrooms
            },
            {
                accessorKey: "squareFeet",
                header: "Sqft",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) =>
                    rowA.original.squareFeet - rowB.original.squareFeet
            },
            {
                id: "transit",
                header: "Transit",
                enableSorting: false,
                cell: ({ row }) => (
                    <span className="whitespace-nowrap text-muted-foreground text-xs">
                        {formatTransit(row.original)}
                    </span>
                )
            },
            {
                accessorKey: "searchFitScore",
                header: "Score",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) =>
                    (rowA.original.finalDecisionScore ??
                        rowA.original.searchFitScore ??
                        0) -
                    (rowB.original.finalDecisionScore ??
                        rowB.original.searchFitScore ??
                        0),
                cell: ({ row }) => (
                    <Badge variant="secondary">
                        {row.original.finalDecisionScore ??
                            row.original.searchFitScore}
                    </Badge>
                )
            }
        ],
        [
            data.length,
            compareSelectedIds,
            onCompareSelectedIdsChange,
            data.map,
            refreshingIds
        ]
    )

    const table = useReactTable({
        data,
        columns,
        state: {
            sorting,
            columnVisibility,
            ...(pagination != null && { pagination })
        },
        getRowId: row => String(row.id),
        onSortingChange: setSorting,
        onColumnVisibilityChange: setColumnVisibility,
        onPaginationChange: pagination != null ? onPaginationChange : undefined,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        initialState: {
            sorting: [{ id: "searchFitScore", desc: true }],
            pagination: {
                pageSize: 5
            }
        }
    })

    return (
        <Collapsible
            className="contents"
            defaultOpen
            onOpenChange={open => {
                if (!open) onCollapse?.()
            }}
        >
            <Card className="flex h-full flex-col overflow-hidden rounded-4xl border-border/80 bg-card shadow-md">
                <CardHeader
                    className={cn(
                        "border-b",
                        dockOpen
                            ? "flex-row items-start justify-between gap-3 py-3"
                            : "flex-row items-center justify-between gap-2 py-2"
                    )}
                >
                    {dockOpen ? (
                        <div className="flex items-center gap-2">
                            <CardTitle className="text-base">
                                Datatable
                            </CardTitle>
                            <Badge variant="secondary">
                                {data.length} listings
                            </Badge>
                        </div>
                    ) : (
                        <CollapsibleTrigger asChild>
                            {/* biome-ignore lint/a11y/useSemanticElements: Radix CollapsibleTrigger renders a button; div with button role is intentional for asChild pattern */}
                            <div
                                role="button"
                                tabIndex={0}
                                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-none px-3 py-1.5 text-left hover:bg-muted/30"
                            >
                                <div className="flex items-center gap-2">
                                    <CardTitle className="text-sm">
                                        Datatable
                                    </CardTitle>
                                    <Badge variant="secondary">
                                        {data.length} listings
                                    </Badge>
                                    <Badge
                                        variant="outline"
                                        className="text-xs"
                                    >
                                        {compareSelectedIds.length}/3 compared
                                    </Badge>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    className="h-6 px-2"
                                >
                                    <ArrowsOutSimpleIcon data-icon="inline-start" />
                                    Expand
                                </Button>
                            </div>
                        </CollapsibleTrigger>
                    )}
                </CardHeader>

                {dockOpen && (
                    <div className="flex items-center justify-between gap-3 border-b px-4 py-2">
                        <Badge variant="outline">
                            {compareSelectedIds.length}/3 compared
                        </Badge>
                        <div className="flex items-center gap-2">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm">
                                        <Columns className="size-4" />
                                        Columns
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="end"
                                    className="w-48"
                                >
                                    {table
                                        .getAllColumns()
                                        .filter(
                                            column =>
                                                typeof column.accessorFn !==
                                                    "undefined" ||
                                                column.id === "select" ||
                                                column.id === "actions" ||
                                                column.id === "transit"
                                        )
                                        .map(column => (
                                            <DropdownMenuCheckboxItem
                                                key={column.id}
                                                checked={column.getIsVisible()}
                                                onCheckedChange={value =>
                                                    column.toggleVisibility(
                                                        !!value
                                                    )
                                                }
                                            >
                                                {typeof column.columnDef
                                                    .header === "string"
                                                    ? column.columnDef.header
                                                    : column.id === "select"
                                                      ? "Compare"
                                                      : column.id === "actions"
                                                        ? "Actions"
                                                        : column.id ===
                                                            "transit"
                                                          ? "Transit"
                                                          : column.id}
                                            </DropdownMenuCheckboxItem>
                                        ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <Button
                                variant="default"
                                size="sm"
                                onClick={event =>
                                    onAddApartment(event.currentTarget)
                                }
                            >
                                <PlusIcon data-icon="inline-start" />
                                Add
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!canEditApartment}
                                onClick={event =>
                                    onEditApartment(event.currentTarget)
                                }
                            >
                                <PencilSimpleIcon data-icon="inline-start" />
                                Edit
                            </Button>
                            <CollapsibleTrigger asChild>
                                <Button variant="ghost" size="sm">
                                    <ArrowsInSimpleIcon data-icon="inline-start" />
                                    Collapse
                                </Button>
                            </CollapsibleTrigger>
                        </div>
                    </div>
                )}

                <CollapsibleContent>
                    <CardContent className="min-h-0 flex-1 overflow-auto p-0">
                        <div className="overflow-x-auto px-2 py-4">
                            <Table className="min-w-full text-sm">
                                <TableHeader>
                                    {table
                                        .getHeaderGroups()
                                        .map(headerGroup => (
                                            <TableRow key={headerGroup.id}>
                                                {headerGroup.headers.map(
                                                    header => {
                                                        const column =
                                                            header.column
                                                        const canSort =
                                                            column.getCanSort()
                                                        return canSort ? (
                                                            <SortHeader
                                                                key={header.id}
                                                                column={column}
                                                            >
                                                                {flexRender(
                                                                    header
                                                                        .column
                                                                        .columnDef
                                                                        .header,
                                                                    header.getContext()
                                                                )}
                                                            </SortHeader>
                                                        ) : (
                                                            <TableHead
                                                                key={header.id}
                                                            >
                                                                {flexRender(
                                                                    header
                                                                        .column
                                                                        .columnDef
                                                                        .header,
                                                                    header.getContext()
                                                                )}
                                                            </TableHead>
                                                        )
                                                    }
                                                )}
                                            </TableRow>
                                        ))}
                                </TableHeader>
                                <TableBody>
                                    {table.getRowModel().rows.map(row => {
                                        const selected =
                                            row.original.id === selectedId
                                        return (
                                            <TableRow
                                                key={row.id}
                                                className={cn(
                                                    "cursor-pointer transition-colors",
                                                    selected
                                                        ? "bg-muted/30 [&>td]:bg-muted/30"
                                                        : "hover:bg-muted/20 [&>td]:hover:bg-muted/20"
                                                )}
                                                tabIndex={0}
                                                onClick={() =>
                                                    onSelect(row.original.id)
                                                }
                                                onDoubleClick={() =>
                                                    onOpenDetails(
                                                        row.original.id
                                                    )
                                                }
                                                onKeyDown={e => {
                                                    if (
                                                        e.key === "Enter" ||
                                                        e.key === " "
                                                    ) {
                                                        e.preventDefault()
                                                        onSelect(
                                                            row.original.id
                                                        )
                                                    }
                                                }}
                                            >
                                                {row
                                                    .getVisibleCells()
                                                    .map(cell => (
                                                        <TableCell
                                                            key={cell.id}
                                                        >
                                                            {flexRender(
                                                                cell.column
                                                                    .columnDef
                                                                    .cell,
                                                                cell.getContext()
                                                            )}
                                                        </TableCell>
                                                    ))}
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>

                    <CardFooter className="border-t px-4 py-3">
                        <div className="flex w-full items-center justify-end gap-3 text-muted-foreground text-sm">
                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1 text-xs">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={!table.getCanPreviousPage()}
                                        onClick={() => table.previousPage()}
                                    >
                                        Previous
                                    </Button>
                                    <span className="px-2 tabular-nums">
                                        {table.getState().pagination.pageIndex +
                                            1}
                                        /{table.getPageCount()}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={!table.getCanNextPage()}
                                        onClick={() => table.nextPage()}
                                    >
                                        Next
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </CardFooter>
                </CollapsibleContent>
            </Card>
        </Collapsible>
    )
}
