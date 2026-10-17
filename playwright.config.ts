import { defineConfig, devices } from '@playwright/test';

// Covers the highest-value browser paths that unit tests can't: real
// gestures, IndexedDB across reloads, backups, and cross-tab sync. Every test
// gets a fresh browser context, so each starts with an empty workspace.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5500',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:5500',
    reuseExistingServer: !process.env.CI,
  },
});
