import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.ts",
    exclude: ["e2e/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "text-summary"],
      exclude: [
        "src/components/ui/**",
        "src/setupTests.ts",
        "src/vite-env.d.ts",
        "**/*.test.*",
        "src/main.tsx"
      ]
    },
  },
})
