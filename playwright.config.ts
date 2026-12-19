import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://127.0.0.1:4367', trace: 'retain-on-failure' },
  webServer: {
    command: 'pnpm exec vite preview --host 127.0.0.1 --port 4367 --strictPort',
    url: 'http://127.0.0.1:4367',
  },
  projects: [
    { name: 'desktop' },
    { name: 'phone', use: { viewport: { width: 375, height: 812 }, hasTouch: true } },
  ],
})
