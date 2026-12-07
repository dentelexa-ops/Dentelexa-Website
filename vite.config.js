import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // three.js is ~130 kB gzipped and only loads after the page is interactive.
    chunkSizeWarningLimit: 700,
  },
});
