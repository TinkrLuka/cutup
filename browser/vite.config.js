import { defineConfig } from 'vite';
export default defineConfig({
  base: './', // the same build also runs from a folder on another page
  server: { port: 5290, strictPort: true, host: '127.0.0.1', open: false },
  preview: { port: 5290, strictPort: true, host: '127.0.0.1', open: false },
  build: { target: 'esnext', chunkSizeWarningLimit: 6000,
    // same names every build, so the hosted page can be updated file by file
    rollupOptions: { output: { entryFileNames: 'assets/game.js', assetFileNames: 'assets/[name][extname]' } } },
});
