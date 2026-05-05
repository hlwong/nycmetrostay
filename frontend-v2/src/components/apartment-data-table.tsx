import {
    ArrowDown,
    ArrowsInSimpleIcon,
    ArrowsOutSimpleIcon,
    ArrowUp,
    CaretUpDown,
    PencilSimpleIcon,
    PlusIcon
} from "@phosphor-icons/react"
import {
    type ColumnDef,
    flexRender,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    type Row,
    type SortingState,
    useReactTable
} from "@tanstack/react-table"
import { useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Card,
    CardAction,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
    CollapsibleContent,
    CollapsibleTrigger
} from "@/components/ui/collapsible"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import type { Apartment } from "@/types"

function formatRent(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

function limitCompareSelection(ids: string[]) {
    return Array.from(new Set(ids)).slice(-3)
}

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
    return (
        <TableHead
            className={cn("cursor-pointer select-none", className)}
            onClick={() => column.toggleSorting(sorted === "asc")}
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
    onCompare,
    canCompare,
    onAddApartment,
    onEditApartment,
    canEditApartment,
    onOpenDetails,
    dockOpen
}: {
    data: Apartment[]
    selectedId: string | null
    compareSelectedIds: string[]
    onCompareSelectedIdsChange: (ids: string[]) => void
    onSelect: (id: string) => void
    onCompare: () => void
    canCompare: boolean
    onAddApartment: (trigger?: HTMLElement) => void
    onEditApartment: (trigger?: HTMLElement) => void
    canEditApartment: boolean
    onOpenDetails: (id: string) => void
    dockOpen: boolean
}) {
    const [sorting, setSorting] = useState<SortingState>([])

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
                        <span className="text-xs uppercase tracking-wide text-muted-foreground">
                            Compare
                        </span>
                    )
                },
                cell: ({ row }) => {
                    const checked = compareSelectedIds.includes(row.original.id)
                    return (
                        <Checkbox
                            aria-label={`Select ${row.original.address} for compare`}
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
                accessorKey: "address",
                header: "Apartment",
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="max-w-[150px] space-y-1">
                        <div className="truncate font-medium">
                            {row.original.address}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                            {row.original.neighborhood}
                        </div>
                    </div>
                )
            },
            {
                accessorKey: "rent",
                header: "Rent",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) =>
                    rowA.original.rent - rowB.original.rent,
                cell: ({ row }) => formatRent(row.original.rent)
            },
            {
                accessorKey: "beds",
                header: "Beds",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) => {
                    const a = rowA.original.beds
                    const b = rowB.original.beds
                    const scoreA = a.includes("Studio")
                        ? 0
                        : a.includes("1")
                          ? 1
                          : a.includes("2")
                            ? 2
                            : 3
                    const scoreB = b.includes("Studio")
                        ? 0
                        : b.includes("1")
                          ? 1
                          : b.includes("2")
                            ? 2
                            : 3
                    return scoreA - scoreB
                }
            },
            {
                accessorKey: "baths",
                header: "Baths"
            },
            {
                accessorKey: "sqft",
                header: "Sqft",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) =>
                    rowA.original.sqft - rowB.original.sqft
            },
            {
                accessorKey: "score",
                header: "Score",
                sortingFn: (rowA: Row<Apartment>, rowB: Row<Apartment>) =>
                    rowA.original.score - rowB.original.score,
                cell: ({ row }) => (
                    <Badge variant="secondary">{row.original.score}</Badge>
                )
            },
            {
                accessorKey: "status",
                header: "Status",
                cell: ({ row }) => (
                    <Badge
                        variant={
                            row.original.id === selectedId
                                ? "default"
                                : "outline"
                        }
                    >
                        {row.original.status}
                    </Badge>
                )
            }
        ],
        [
            data.length,
            compareSelectedIds,
            onCompareSelectedIdsChange,
            selectedId,
            data.map
        ]
    )

    const table = useReactTable({
        data,
        columns,
        state: {
            sorting
        },
        getRowId: row => row.id,
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        initialState: {
            pagination: {
                pageSize: 5
            }
        }
    })

    return (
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
                    <>
                        <div className="space-y-1">
                            <CardTitle className="text-base">
                                Datatable
                            </CardTitle>
                        </div>
                        <CardAction className="flex items-center gap-2">
                            <Badge variant="secondary">
                                {data.length} listings
                            </Badge>
                            <Button
                                variant="outline"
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
                                <Button variant="outline" size="sm">
                                    <ArrowsInSimpleIcon data-icon="inline-start" />
                                    Collapse
                                </Button>
                            </CollapsibleTrigger>
                        </CardAction>
                    </>
                ) : (
                    <CollapsibleTrigger asChild>
                        <button
                            type="button"
                            className="flex w-full items-center justify-between gap-2 rounded-none px-3 py-1.5 text-left hover:bg-muted/30"
                        >
                            <div className="flex items-center gap-2">
                                <CardTitle className="text-sm">
                                    Datatable
                                </CardTitle>
                                <Badge variant="secondary">
                                    {data.length} listings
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
                        </button>
                    </CollapsibleTrigger>
                )}
            </CardHeader>

            <CollapsibleContent>
                <CardContent className="min-h-0 flex-1 p-0">
                    <ScrollArea className="h-full">
                        <div className="p-4">
                            <Table>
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
                                                                className={cn({
                                                                    "w-10":
                                                                        column.id ===
                                                                        "select",
                                                                    "w-[160px]":
                                                                        column.id ===
                                                                        "address",
                                                                    "w-[90px]":
                                                                        column.id ===
                                                                        "rent" ||
                                                                        column.id ===
                                                                        "status",
                                                                    "w-[70px]":
                                                                        column.id ===
                                                                        "beds" ||
                                                                        column.id ===
                                                                        "baths" ||
                                                                        column.id ===
                                                                        "sqft" ||
                                                                        column.id ===
                                                                        "score"
                                                                })}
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
                                                                className={cn({
                                                                    "w-10":
                                                                        header.column
                                                                            .id ===
                                                                        "select",
                                                                    "w-[160px]":
                                                                        header.column
                                                                            .id ===
                                                                        "address"
                                                                })}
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
                                                onClick={() =>
                                                    onSelect(row.original.id)
                                                }
                                                onDoubleClick={() =>
                                                    onOpenDetails(
                                                        row.original.id
                                                    )
                                                }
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
                    </ScrollArea>
                </CardContent>

                <CardFooter className="border-t px-4 py-3">
                    <div className="flex w-full items-center justify-between gap-3 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <Badge variant="outline">
                                {compareSelectedIds.length}/3 checked
                            </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                            {table.getPageCount() > 1 && (
                                <div className="flex items-center gap-1 text-xs">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={!table.getCanPreviousPage()}
                                        onClick={() =>
                                            table.previousPage()
                                        }
                                    >
                                        Previous
                                    </Button>
                                    <span className="px-2 tabular-nums">
                                        {table.getState().pagination
                                            .pageIndex + 1}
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
                            )}
                            <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                                Export
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!canCompare}
                                onClick={() => {
                                    if (canCompare) {
                                        onCompare()
                                    }
                                }}
                            >
                                Compare checked
                            </Button>
                        </div>
                        </div>
                    </div>
                </CardFooter>
            </CollapsibleContent>
        </Card>
    )
}
