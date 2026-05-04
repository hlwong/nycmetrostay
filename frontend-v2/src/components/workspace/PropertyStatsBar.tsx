import { Card, CardContent } from "@/components/ui/card"

type PropertyStatsBarProps = {
  rent: string
  beds: string
  sqft: number
}

export function PropertyStatsBar({ rent, beds, sqft }: PropertyStatsBarProps) {
  return (
    <Card className="overflow-hidden rounded-4xl border-border/70 bg-card shadow-none" size="sm">
      <CardContent className="grid grid-cols-3 divide-x divide-border/70 p-0">
        <div className="grid gap-0.5 px-3 py-2.5">
          <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Rent</span>
          <span className="text-sm font-medium tabular-nums">{rent}</span>
        </div>
        <div className="grid gap-0.5 px-3 py-2.5">
          <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Beds</span>
          <span className="text-sm font-medium">{beds}</span>
        </div>
        <div className="grid gap-0.5 px-3 py-2.5">
          <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Sqft</span>
          <span className="text-sm font-medium tabular-nums">{sqft}</span>
        </div>
      </CardContent>
    </Card>
  )
}
