import {
    ArrowDownIcon,
    ArrowSquareOutIcon,
    ArrowUpIcon,
    CaretUpDownIcon,
    PencilSimpleIcon,
    PlusIcon
} from "@phosphor-icons/react"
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
import { Columns } from "lucide-react"
import { useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select"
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

const rentFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
})
function formatRent(value: number) {
    return rentFormatter.format(value)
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
    rejected: { label: "Rejected", variant: "outline" },
    deleted: { label: "Deleted", variant: "outline" }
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
    totalListings,
    medianRent,
    bestScore,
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
    totalListings: number
    medianRent: string
    bestScore: number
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
                    const checked = new Set(compareSelectedIds).has(
                        row.original.id
                    )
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
                accessorKey: "addressInput",
                header: "Apartment",
                enableSorting: false,
                cell: ({ row }) => {
                    const borough = extractBorough(
                        row.original.addressNormalized
                    )
                    return (
                        <div className="space-y-1">
                            <div className="flex items-center gap-1.5 font-medium">
                                {row.original.addressInput}
                                {row.original.listingUrl && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-5 text-muted-foreground hover:text-foreground"
                                        onClick={e => {
                                            e.stopPropagation()
                                            window.open(
                                                row.original.listingUrl,
                                                "_blank",
                                                "noopener,noreferrer"
                                            )
                                        }}
                                        title="View listing"
                                    >
                                        <ArrowSquareOutIcon className="size-3" />
                                    </Button>
                                )}
                            </div>
                            {borough && (
                                <div className="text-muted-foreground/70 text-xs">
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
                    <span className="whitespace-nowrap text-muted-foreground/70 text-xs">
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
        [data.length, compareSelectedIds, onCompareSelectedIdsChange, data.map]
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
        <div className="flex h-full flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2">
                    <Badge variant="secondary">{totalListings} listings</Badge>
                    <Badge variant="secondary">Median: {medianRent}</Badge>
                    <Badge variant="secondary">Best: {bestScore}</Badge>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                        {compareSelectedIds.length}/3 compared
                    </Badge>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">
                                <Columns className="size-4" />
                                Columns
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            {table
                                .getAllColumns()
                                .reduce<React.ReactNode[]>((acc, column) => {
                                    if (
                                        typeof column.accessorFn ===
                                            "undefined" &&
                                        column.id !== "select" &&
                                        column.id !== "transit"
                                    )
                                        return acc
                                    acc.push(
                                        <DropdownMenuCheckboxItem
                                            key={column.id}
                                            checked={column.getIsVisible()}
                                            onCheckedChange={value =>
                                                column.toggleVisibility(!!value)
                                            }
                                        >
                                            {typeof column.columnDef.header ===
                                            "string"
                                                ? column.columnDef.header
                                                : column.id === "select"
                                                  ? "Compare"
                                                  : column.id === "transit"
                                                    ? "Transit"
                                                    : column.id}
                                        </DropdownMenuCheckboxItem>
                                    )
                                    return acc
                                }, [])}
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <div className="flex items-center gap-0">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={!_canCompare}
                            onClick={() => {
                                _onCompare()
                            }}
                        >
                            Compare
                        </Button>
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
                    </div>
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-4 pb-4">
                <div className="overflow-hidden rounded-lg border">
                    <Table>
                        <TableHeader className="sticky top-0 z-10 bg-muted/50">
                            {table.getHeaderGroups().map(headerGroup => (
                                <TableRow key={headerGroup.id}>
                                    {headerGroup.headers.map(header => {
                                        const column = header.column
                                        const canSort = column.getCanSort()
                                        return canSort ? (
                                            <SortHeader
                                                key={header.id}
                                                column={column}
                                            >
                                                {flexRender(
                                                    header.column.columnDef
                                                        .header,
                                                    header.getContext()
                                                )}
                                            </SortHeader>
                                        ) : (
                                            <TableHead key={header.id}>
                                                {flexRender(
                                                    header.column.columnDef
                                                        .header,
                                                    header.getContext()
                                                )}
                                            </TableHead>
                                        )
                                    })}
                                </TableRow>
                            ))}
                        </TableHeader>
                        <TableBody>
                            {table.getRowModel().rows.map(row => {
                                const selected = row.original.id === selectedId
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
                                            onOpenDetails(row.original.id)
                                        }
                                        onKeyDown={e => {
                                            if (
                                                e.key === "Enter" ||
                                                e.key === " "
                                            ) {
                                                e.preventDefault()
                                                onSelect(row.original.id)
                                            }
                                        }}
                                    >
                                        {row.getVisibleCells().map(cell => (
                                            <TableCell key={cell.id}>
                                                {flexRender(
                                                    cell.column.columnDef.cell,
                                                    cell.getContext()
                                                )}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                )
                            })}
                            {Array.from({
                                length: Math.max(
                                    0,
                                    table.getState().pagination.pageSize -
                                        table.getRowModel().rows.length
                                )
                            }).map((_, i) => (
                                // biome-ignore lint/suspicious/noArrayIndexKey: static filler rows, never reorder
                                <TableRow key={`empty-${i}`} className="h-12">
                                    {table.getAllColumns().map(column => (
                                        <TableCell key={column.id} />
                                    ))}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>
            <div className="flex items-center justify-between gap-4 border-t px-4 py-2">
                <Label
                    htmlFor="rows-per-page"
                    className="text-muted-foreground text-xs"
                >
                    Rows per page
                </Label>
                <div className="flex items-center gap-1 text-xs">
                    <Select
                        value={`${table.getState().pagination.pageSize}`}
                        onValueChange={value => {
                            table.setPageSize(Number(value))
                        }}
                    >
                        <SelectTrigger
                            size="sm"
                            className="h-7 w-16"
                            id="rows-per-page"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent side="top">
                            {[5, 10, 20, 50].map(size => (
                                <SelectItem key={size} value={`${size}`}>
                                    {size}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="text-muted-foreground text-xs">
                    Page {table.getState().pagination.pageIndex + 1} of{" "}
                    {table.getPageCount()}
                </div>
                <div className="flex items-center gap-0.5">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!table.getCanPreviousPage()}
                        onClick={() => table.previousPage()}
                    >
                        Previous
                    </Button>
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
    )
}
