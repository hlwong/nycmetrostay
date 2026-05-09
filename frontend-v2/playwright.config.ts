import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'bash scripts/start-stack.sh',
      url: 'http://localhost:5173',
      timeout: 60000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'docker compose -f ../../docker-compose.yml up -d backend',
      port: 8000,
      timeout: 30000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
