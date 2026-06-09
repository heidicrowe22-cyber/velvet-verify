import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Produce a single bundle that Apps Script can serve as HTML
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
    // Proxy detection requests to local Electron during development
    proxy: {
      '/detect': {
        target: 'http://localhost:49821',
        changeOrigin: true,
      },
    },
  },
});