import { defineConfig } from 'vite';

// Relative paths, so the built site works from any folder: a domain root, a preview link, a file server.
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
});
