import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  // Base path defaults to '/' in dev/test, './' in manual production builds (relocatable on GitHub Pages with HashRouter),
  // and can be overridden via VITE_BASE_PATH (e.g., '/arknights-web-app/' in GitHub Actions).
  const base = env.VITE_BASE_PATH || (mode === 'production' ? './' : '/');

  return {
    base,
    plugins: [react(), tailwindcss()],
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.ts',
      css: true,
      testTimeout: 15000,
    },
  };
});
