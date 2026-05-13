import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { VendorResult } from "@/types"

type VendorDataCardProps = {
    vendor: VendorResult
}

function formatUSD(value: number): string {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

function parseFeaturesJson(json: string): Record<string, unknown> | null {
    if (!json?.trim()) return null
    try {
        const parsed = JSON.parse(json)
        return typeof parsed === "object" &&
            parsed !== null &&
            !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : null
    } catch {
        return null
    }
}

function formatFeatureValue(value: unknown): string {
    if (value === true) return "Yes"
    if (value === false) return "No"
    if (typeof value === "number") return String(value)
    if (typeof value === "string") return value
    return "—"
}

const FEATURE_LABELS: Record<string, string> = {
    floorCount: "Floors",
    unitCount: "Units",
    cooling: "Cooling",
    heating: "Heating",
    garage: "Garage",
    garageSpaces: "Garage Spaces",
    pool: "Pool",
    fireplace: "Fireplace",
    viewType: "View",
    architectureType: "Architecture",
    roofType: "Roof",
    exteriorType: "Exterior",
    foundationType: "Foundation",
    roomCount: "Rooms"
}

export function VendorDataCard({ vendor }: VendorDataCardProps) {
    const features = parseFeaturesJson(vendor.featuresJson)

    return (
        <Card>
            <CardHeader>
                <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                        Listing Data
                    </span>
                </div>
                <div>
                    {vendor.rent > 0 ? (
                        <div>
                            <CardTitle className="font-semibold text-2xl tabular-nums">
                                {formatUSD(vendor.rent)}
                            </CardTitle>
                            {vendor.rentRangeLow > 0 &&
                                vendor.rentRangeHigh > 0 && (
                                    <p className="text-muted-foreground text-sm">
                                        {formatUSD(vendor.rentRangeLow)} –{" "}
                                        {formatUSD(vendor.rentRangeHigh)}
                                    </p>
                                )}
                        </div>
                    ) : (
                        <CardTitle className="font-semibold text-2xl text-muted-foreground">
                            — &nbsp;
                            <span className="font-normal text-sm">
                                no rent estimate
                            </span>
                        </CardTitle>
                    )}
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Property stats */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    {vendor.bedrooms > 0 && (
                        <Stat label="Beds" value={`${vendor.bedrooms}`} />
                    )}
                    {vendor.bathrooms > 0 && (
                        <Stat label="Baths" value={`${vendor.bathrooms}`} />
                    )}
                    {vendor.squareFeet > 0 && (
                        <Stat
                            label="Sq Ft"
                            value={`${vendor.squareFeet.toLocaleString()}`}
                        />
                    )}
                    {vendor.yearBuilt > 0 && (
                        <Stat
                            label="Year Built"
                            value={`${vendor.yearBuilt}`}
                        />
                    )}
                    {vendor.lastSalePrice > 0 && (
                        <Stat
                            label="Last Sale"
                            value={formatUSD(vendor.lastSalePrice)}
                        />
                    )}
                </div>

                {/* Property features from RentCast */}
                {features && Object.keys(features).length > 0 && (
                    <div className="space-y-1">
                        <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                            Features
                        </span>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                            {Object.entries(features).map(([key, value]) => {
                                const label = FEATURE_LABELS[key] ?? key
                                return (
                                    <div
                                        key={key}
                                        className="flex justify-between"
                                    >
                                        <span className="text-muted-foreground">
                                            {label}
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {formatFeatureValue(value)}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* Source attribution */}
                <p className="text-muted-foreground/60 text-xs">
                    Powered by {vendor.sourceName}
                </p>
            </CardContent>
        </Card>
    )
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex justify-between">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium tabular-nums">{value}</span>
        </div>
    )
}
