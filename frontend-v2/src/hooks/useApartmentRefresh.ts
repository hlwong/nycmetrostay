import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { pollForCompletion, refreshApartment } from "@/api/client"

export function useApartmentRefresh(onRefreshComplete?: () => void) {
    const [refreshing, setRefreshing] = useState(false)
    const abortRef = useRef<AbortController | null>(null)

    useEffect(() => {
        return () => {
            abortRef.current?.abort()
        }
    }, [])

    async function handleRefresh(apartmentId: number, force = false) {
        abortRef.current?.abort()
        const controller = new AbortController()
        abortRef.current = controller

        setRefreshing(true)
        toast.loading("Refreshing…")

        try {
            const result = await refreshApartment(
                apartmentId,
                ["vendor", "geocode", "commute", "subway", "poi"],
                controller.signal,
                force
            )

            if (result.conflict) {
                toast.dismiss()
                toast.error("Already refreshing — please wait")
                setRefreshing(false)
                return
            }

            const pollResult = await pollForCompletion(
                apartmentId,
                result.requestId,
                60000,
                controller.signal
            )

            toast.dismiss()

            if (pollResult.status === "completed") {
                toast.success("Apartment refreshed")
                onRefreshComplete?.()
            } else if (pollResult.status === "failed") {
                toast.error("Refresh failed")
            } else if (pollResult.status === "timeout") {
                toast.warning(
                    "Refresh taking longer than expected — data will update when ready"
                )
            }
        } catch (error) {
            toast.dismiss()
            if (error instanceof DOMException && error.name === "AbortError") {
                // Silent — component unmounted
            } else {
                toast.error("Refresh failed")
            }
        } finally {
            setRefreshing(false)
            if (abortRef.current === controller) {
                abortRef.current = null
            }
        }
    }

    return { refreshing, handleRefresh }
}
