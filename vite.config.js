import { defineConfig } from 'vitest/config';
// three.js is large by nature; it is loaded after the page is readable
export default defineConfig({ build: { target: 'es2022', chunkSizeWarningLimit: 900 }, test: { include: ['tests/unit/**/*.test.js'] } });
