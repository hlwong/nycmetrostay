import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { initFaro } from "@/observability/faro.config"
import App from "./App.tsx"

initFaro()

const rootElement = document.getElementById("root")
if (!rootElement) throw new Error("Root element not found")
createRoot(rootElement).render(
    <StrictMode>
        <ThemeProvider>
            <TooltipProvider>
                <App />
                <Toaster richColors />
            </TooltipProvider>
        </ThemeProvider>
    </StrictMode>
)
