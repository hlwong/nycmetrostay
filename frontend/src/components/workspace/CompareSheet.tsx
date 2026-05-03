import type { Apartment, Preferences } from "../../types"
import ComparisonRow from "../comparison/ComparisonRow"
import { Button } from "../ui/button"
import { Card, CardContent, CardHeader } from "../ui/card"
import { Table, TableBody, TableHead, TableHeader, TableRow } from "../ui/table"

const compareRows = [
    "status",
    "rent",
    "bedsBaths",
    "searchFit",
    "finalDecision",
    "commute",
    "subway",
    "essentials",
    "keyFeatures",
    "shortNote"
] as const

export function CompareSheet({
    apartments,
    onClose,
    preferences
}: {
    apartments: Apartment[]
    onClose: () => void
    preferences: Preferences
}) {
    return (
        <aside>
            <Card className="space-y-5 p-0">
                <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-0">
                    <div className="space-y-2">
                        <p className="eyebrow">Compare Mode</p>
                        <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                            Focused shortlist
                        </h2>
                        <p className="text-sm leading-6 text-[var(--muted-foreground)]">
                            The map stays visible while the right rail swaps to
                            a compact comparison readout.
                        </p>
                    </div>
                    <Button variant="secondary" type="button" onClick={onClose}>
                        Exit compare
                    </Button>
                </CardHeader>

                <CardContent>
                    <Table className="min-w-max">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="sticky left-0 z-20 min-w-[180px] align-top border bg-background p-3 text-left">
                                    <span className="eyebrow">Apartments</span>
                                    <strong>
                                        {apartments.length} selected
                                    </strong>
                                </TableHead>
                                {apartments.map(apartment => (
                                    <TableHead
                                        className="min-w-[180px] align-top border bg-background p-3 text-left"
                                        key={apartment.id}
                                    >
                                        <strong>
                                            {apartment.addressInput}
                                        </strong>
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {compareRows.map(rowId => (
                                <ComparisonRow
                                    apartmentColumns={apartments}
                                    commuteScenario={{
                                        destination:
                                            preferences.commuteDestination,
                                        hour: preferences.commuteArriveByHour,
                                        minute: preferences.commuteArriveByMinute
                                    }}
                                    key={rowId}
                                    rowId={rowId}
                                    selectedPoiRadiusMiles={
                                        preferences.poiRadiusMiles
                                    }
                                />
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </aside>
    )
}
