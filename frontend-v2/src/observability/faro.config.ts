import { ReactIntegration } from "@grafana/faro-react"
import type { Faro } from "@grafana/faro-web-sdk"
import {
    ConsoleInstrumentation,
    ErrorsInstrumentation,
    initializeFaro,
    PerformanceInstrumentation,
    SessionInstrumentation,
    WebVitalsInstrumentation
} from "@grafana/faro-web-sdk"

const COLLECTOR_URL =
    import.meta.env.VITE_FARO_COLLECTOR_URL ?? "http://localhost:12346/collect"

/** The Faro SDK instance, or undefined when gated or initialization fails. */
export type FaroInstance = Faro | undefined

/**
 * Initializes the Grafana Faro Web SDK.
 * Returns the Faro instance for pushEvent use, or undefined when gated.
 */
export function initFaro(): FaroInstance {
    if (import.meta.env.VITE_FARO_ENABLED === "false") {
        return undefined
    }

    try {
        return initializeFaro({
            url: COLLECTOR_URL,
            app: {
                name: "nycmetrostay-frontend",
                environment: "development"
            },
            instrumentations: [
                new ErrorsInstrumentation(),
                new WebVitalsInstrumentation(),
                new ConsoleInstrumentation(),
                new SessionInstrumentation(),
                new PerformanceInstrumentation(),
                new ReactIntegration()
            ]
        })
    } catch {
        // Faro initialization failure must not block app render
        return undefined
    }
}
