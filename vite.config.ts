import preact from '@preact/preset-vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [preact()],
  test: {
    environment: 'happy-dom',
    // Globals let Testing Library clean up the DOM after each test.
    globals: true,
  },
})
