import { ReactIntegration } from "@grafana/faro-react"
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

export function initFaro(): void {
    if (import.meta.env.VITE_FARO_ENABLED === "false") {
        return
    }

    try {
        initializeFaro({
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
    }
}
