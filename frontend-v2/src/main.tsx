import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { initFaro } from "@/observability/faro.config"
import { FaroProvider } from "@/observability/faro.context"
import App from "./App.tsx"

const faro = initFaro()

const rootElement = document.getElementById("root")
if (!rootElement) throw new Error("Root element not found")
createRoot(rootElement).render(
    <StrictMode>
        <ThemeProvider>
            <TooltipProvider>
                <FaroProvider faro={faro}>
                    <App />
                </FaroProvider>
                <Toaster richColors />
            </TooltipProvider>
        </ThemeProvider>
    </StrictMode>
)
