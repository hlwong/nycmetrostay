import type { defaultVisibleRows } from "../../data"
import type { Apartment } from "../../types"
import { TableCell, TableHead, TableRow } from "../ui/table"
import { renderCell } from "./CellRenderers"

const labelMap: Record<(typeof defaultVisibleRows)[number], string> = {
    address: "Address",
    rent: "Rent",
    pricePerSqft: "Price/sqft",
    bedsBaths: "Beds/Baths",
    status: "Status",
    searchFit: "Search Fit",
    reviewAdjustment: "Review Adjustment",
    finalDecision: "Final Decision",
    locationFit: "Location Fit",
    apartmentSpecFit: "Apartment Spec Fit",
    commuteScenario: "Commute scenario",
    commute: "Commute",
    subway: "Subway",
    essentials: "Essentials",
    mustHaveStatus: "Must-have status",
    keyFeatures: "Key features",
    tags: "Tags",
    warnings: "Warnings",
    shortNote: "Short note"
}

interface ComparisonRowProps {
    apartmentColumns: Apartment[]
    rowId: (typeof defaultVisibleRows)[number]
    selectedPoiRadiusMiles: number
    commuteScenario?: { destination: string; hour: number; minute: number }
}

export default function ComparisonRow({
    apartmentColumns,
    rowId,
    selectedPoiRadiusMiles,
    commuteScenario
}: ComparisonRowProps) {
    return (
        <TableRow>
            <TableHead className="sticky left-0 z-20 align-top border bg-background p-3 text-left">
                {labelMap[rowId]}
            </TableHead>
            {apartmentColumns.map(apartment => (
                <TableCell
                    className="align-top border p-3"
                    key={`${rowId}-${apartment.id}`}
                >
                    {renderCell(
                        rowId,
                        apartment,
                        selectedPoiRadiusMiles,
                        commuteScenario
                    )}
                </TableCell>
            ))}
        </TableRow>
    )
}
