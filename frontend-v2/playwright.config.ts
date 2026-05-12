import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
    testDir: "./e2e",
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: "html",
    timeout: 30000,
    use: {
        baseURL: "http://localhost:5173",
        trace: "on-first-retry"
    },
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
    webServer: [
        {
            command:
                "cd ../backend && DATABASE_PATH=data/nycmetrostay-mock-backup.db ./nycmetrostay-backend",
            url: "http://localhost:8000/api/healthz",
            timeout: 15000,
            reuseExistingServer: !process.env.CI
        },
        {
            command: "npm run dev",
            url: "http://localhost:5173",
            timeout: 15000,
            reuseExistingServer: !process.env.CI,
            env: {
                VITE_FARO_ENABLED: "false"
            }
        }
    ]
})
