import { defineConfig, devices } from '@playwright/test';

const gl = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: 3, timeout: 45_000, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', launchOptions: gl },
  webServer: { command: 'npm run preview -- --port 4173 --host 127.0.0.1', url: 'http://127.0.0.1:4173', reuseExistingServer: true },
  projects: [
    { name: 'laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } },
  ],
});
