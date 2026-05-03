import { hasRenderableApartmentCoordinates } from "../../map/map-shell-contract"
import type { Apartment } from "../../types"
import {
    confidenceLabels,
    formatBedsBaths,
    formatCurrency,
    formatMinutes,
    getBestAvailableLabel,
    getBestAvailableScore,
    workflowLabels
} from "../../workbench"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import { Card, CardContent, CardHeader } from "../ui/card"

export function ResultsPane({
    apartments,
    compareApartmentIds,
    focusedApartmentId,
    onCompareSelected,
    onFocusApartment,
    onRefreshApartment,
    onToggleCompare
}: {
    apartments: Apartment[]
    compareApartmentIds: number[]
    focusedApartmentId: number | null
    onCompareSelected: () => void
    onFocusApartment: (apartmentId: number, surface: string) => void
    onRefreshApartment: (apartmentId: number) => void
    onToggleCompare: (apartmentId: number) => void
}) {
    return (
        <aside>
            <Card className="overflow-hidden p-0">
                <CardHeader className="gap-2 pb-0">
                    <div className="space-y-1">
                        <p className="eyebrow">Results</p>
                        <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                            Browse apartments
                        </h2>
                    </div>
                </CardHeader>

                <CardContent className="space-y-3">
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5">
                        <span className="text-sm text-[var(--muted-foreground)]">
                            {apartments.length} apartment
                            {apartments.length === 1 ? "" : "s"} in this shell
                        </span>
                        <Button
                            variant="secondary"
                            size="sm"
                            type="button"
                            onClick={onCompareSelected}
                            disabled={compareApartmentIds.length < 2}
                        >
                            Compare selected ({compareApartmentIds.length})
                        </Button>
                    </div>

                    <section
                        className="flex flex-col gap-2.5"
                        aria-label="Apartment results"
                    >
                        {apartments.map(apartment => {
                            const missingCoordinates =
                                !hasRenderableApartmentCoordinates(apartment)
                            const bestScore = getBestAvailableScore(apartment)
                            const subwayMinutes = formatMinutes(
                                apartment.computed.nearestSubwayMinutes
                            )

                            return (
                                <Card
                                    key={apartment.id}
                                    size="sm"
                                    className={`overflow-hidden border transition-all ${
                                        focusedApartmentId === apartment.id
                                            ? "border-[var(--primary)] shadow-[var(--shadow-soft)]"
                                            : "border-[var(--border)]"
                                    }`}
                                >
                                    <CardHeader className="gap-3 border-b bg-[var(--surface-strong)]">
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex flex-wrap gap-2">
                                                <Badge
                                                    className={`${
                                                        apartment.workflowStatus ===
                                                        "rejected"
                                                            ? "border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]"
                                                            : ""
                                                    }`}
                                                >
                                                    {
                                                        workflowLabels[
                                                            apartment
                                                                .workflowStatus
                                                        ]
                                                    }
                                                </Badge>
                                                <Badge>
                                                    {
                                                        confidenceLabels[
                                                            apartment.confidence
                                                        ]
                                                    }
                                                </Badge>
                                                <Badge
                                                    className={
                                                        missingCoordinates
                                                            ? "border-[var(--warning-border)] bg-[var(--warning-soft)] text-[var(--warning)]"
                                                            : ""
                                                    }
                                                >
                                                    {missingCoordinates
                                                        ? "Map pending"
                                                        : "On map"}
                                                </Badge>
                                            </div>
                                            <Button
                                                variant={
                                                    compareApartmentIds.includes(
                                                        apartment.id
                                                    )
                                                        ? "default"
                                                        : "secondary"
                                                }
                                                size="sm"
                                                type="button"
                                                aria-pressed={compareApartmentIds.includes(
                                                    apartment.id
                                                )}
                                                onClick={() =>
                                                    onToggleCompare(
                                                        apartment.id
                                                    )
                                                }
                                            >
                                                {compareApartmentIds.includes(
                                                    apartment.id
                                                )
                                                    ? "Selected"
                                                    : "Compare"}
                                            </Button>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-3 pt-3">
                                        <button
                                            className="flex w-full flex-col gap-2 rounded-[18px] text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                                            type="button"
                                            onClick={() =>
                                                onFocusApartment(
                                                    apartment.id,
                                                    "results_row"
                                                )
                                            }
                                        >
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="space-y-0.5">
                                                    <strong className="block text-base leading-5 text-[var(--foreground)]">
                                                        {apartment.addressInput}
                                                    </strong>
                                                    <span className="text-xs uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                                                        {missingCoordinates
                                                            ? "Waiting on coordinates"
                                                            : "Pinned in the live workspace"}
                                                    </span>
                                                </div>
                                                <strong className="text-xl font-semibold text-[var(--foreground)]">
                                                    {formatCurrency(
                                                        apartment.rent
                                                    )}
                                                </strong>
                                            </div>
                                            <div className="grid grid-cols-3 gap-2 rounded-[16px] bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--foreground)]">
                                                <span>
                                                    {formatBedsBaths(apartment)}
                                                </span>
                                                <span>
                                                    {formatMinutes(
                                                        apartment.computed
                                                            .commuteMinutes
                                                    )}
                                                </span>
                                                <span>
                                                    {subwayMinutes === "Unknown"
                                                        ? "Subway unknown"
                                                        : `${subwayMinutes} to subway`}
                                                </span>
                                            </div>
                                        </button>
                                        <div className="flex items-center justify-between gap-3 text-sm">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div className="flex items-center gap-2 rounded-full bg-[var(--surface-muted)] px-2.5 py-1">
                                                    <span className="text-xs uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                                                        {getBestAvailableLabel(
                                                            apartment
                                                        )}
                                                    </span>
                                                    <strong className="text-sm text-[var(--foreground)]">
                                                        {bestScore < 0
                                                            ? "Not available"
                                                            : bestScore}
                                                    </strong>
                                                </div>
                                                <span className="truncate text-[var(--muted-foreground)]">
                                                    {
                                                        confidenceLabels[
                                                            apartment.confidence
                                                        ]
                                                    }
                                                </span>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                type="button"
                                                onClick={() =>
                                                    onRefreshApartment(
                                                        apartment.id
                                                    )
                                                }
                                            >
                                                Refresh
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            )
                        })}
                    </section>
                </CardContent>
            </Card>
        </aside>
    )
}
