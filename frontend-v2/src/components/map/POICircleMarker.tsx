import { GlobeIcon, MapPinIcon } from "@phosphor-icons/react"
import { MapMarker, MapPopup } from "@/components/ui/map"
import { CATEGORY_LABELS, POI_ICONS } from "@/lib/poi-constants"
import type { POIPoint } from "@/types"
import { buildOSMPOIMapsUrl, buildPOIMapsUrl } from "@/utils/google-maps-url"

export function POICircleMarker({
    poi,
    color,
    showLabel,
    useMetric
}: {
    poi: POIPoint
    color: string
    showLabel?: boolean
    useMetric: boolean
}) {
    const label =
        CATEGORY_LABELS[poi.type] ??
        poi.type.charAt(0).toUpperCase() + poi.type.slice(1)
    const distance = useMetric
        ? poi.distanceM < 1000
            ? `${Math.round(poi.distanceM)} m`
            : `${(poi.distanceM / 1000).toFixed(1)} km`
        : (() => {
              const miles = poi.distanceM / 1609.344
              return miles < 0.1
                  ? `${Math.round(poi.distanceM * 3.28084)} ft`
                  : `${miles.toFixed(1)} mi`
          })()
    const mapsUrl = buildPOIMapsUrl(poi)
    const Icon = POI_ICONS[poi.type]

    return (
        <MapMarker
            position={[poi.latitude, poi.longitude]}
            zIndexOffset={100}
            divIconClass="poi-marker-icon"
            icon={
                <div className="flex items-center gap-1">
                    {Icon ? (
                        <Icon
                            className="size-5 shrink-0"
                            style={{ color }}
                            weight="fill"
                        />
                    ) : (
                        <div
                            className="size-3 shrink-0 rounded-full shadow-sm ring-1 ring-white"
                            style={{ backgroundColor: color }}
                        />
                    )}
                    {showLabel && (
                        <span className="max-w-25 truncate whitespace-nowrap font-medium text-[10px] text-foreground/80">
                            {poi.name}
                        </span>
                    )}
                </div>
            }
        >
            <MapPopup>
                <div className="min-w-35 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                        {Icon ? (
                            <Icon
                                className="size-5 shrink-0"
                                style={{ color }}
                                weight="fill"
                            />
                        ) : (
                            <div
                                className="size-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: color }}
                            />
                        )}
                        <span className="font-medium text-sm leading-none">
                            {poi.name}
                        </span>
                    </div>
                    <div className="text-muted-foreground text-xs">
                        {distance} · {label}
                    </div>
                    {mapsUrl && (
                        <div className="flex items-center gap-2 pt-0.5">
                            <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-600 text-xs hover:text-blue-700 hover:underline"
                                onClick={e => e.stopPropagation()}
                            >
                                <MapPinIcon className="size-3" />
                                Maps
                            </a>
                            <a
                                href={buildOSMPOIMapsUrl(poi)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-green-600 text-xs hover:text-green-700 hover:underline"
                                onClick={e => e.stopPropagation()}
                            >
                                <GlobeIcon className="size-3" />
                                OSM
                            </a>
                        </div>
                    )}
                </div>
            </MapPopup>
        </MapMarker>
    )
}
