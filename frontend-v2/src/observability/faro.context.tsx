import type React from "react"
import { createContext, useContext } from "react"
import type { FaroInstance } from "@/observability/faro.config"

const FaroContext = createContext<FaroInstance>(undefined)

/**
 * Provides the Faro SDK instance to descendant components via React context.
 */
export function FaroProvider({
    faro,
    children
}: {
    faro: FaroInstance
    children: React.ReactNode
}) {
    return <FaroContext.Provider value={faro}>{children}</FaroContext.Provider>
}

/**
 * Hook to access the Faro SDK instance.
 * Returns undefined when Faro is gated or initialization failed.
 */
export function useFaro(): FaroInstance {
    return useContext(FaroContext)
}
