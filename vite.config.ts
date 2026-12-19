import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { playwright } from '@vitest/browser-playwright'

export default defineConfig({
  base: './',
  plugins: [vue()],
  test: {
    projects: [
      { test: { name: 'logic', include: ['tests/*.test.ts'] } },
      {
        test: {
          name: 'browser',
          include: ['tests/*.browser.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
