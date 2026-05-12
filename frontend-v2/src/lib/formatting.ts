const rentFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
})

export function formatRent(value: number) {
    return rentFormatter.format(value)
}

export function formatBedrooms(bedrooms: number): string {
    if (bedrooms === 0) return "Studio"
    if (bedrooms === 1) return "1BR"
    return `${bedrooms}BR`
}

export function extractBorough(addressNormalized: string): string {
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
