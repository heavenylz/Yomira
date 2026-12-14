import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 45000,
  expect: { timeout: 7000 },
  use: {
    baseURL: 'http://127.0.0.1:3177',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH, args: ['--disable-gpu'] },
  },
  webServer: {
    command: 'node tests/start.mjs',
    url: 'http://127.0.0.1:3177/api/state',
    timeout: 120000,
  },
});
