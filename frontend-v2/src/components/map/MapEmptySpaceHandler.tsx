import { useRef } from "react"
import { useMapEvents } from "react-leaflet"

export function MapEmptySpaceHandler({
    onDeselect
}: {
    onDeselect: () => void
}) {
    const hadPopupRef = useRef(false)

    useMapEvents({
        popupopen: () => {
            hadPopupRef.current = true
        },
        click: e => {
            if (e.propagatedFrom) return
            if (hadPopupRef.current) {
                hadPopupRef.current = false
            } else {
                onDeselect()
            }
        }
    })
    return null
}
