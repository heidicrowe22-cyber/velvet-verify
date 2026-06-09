import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        taskpane: 'src/taskpane/taskpane.html',
        commands: 'src/commands/commands.html',
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
      },
    },
  },
  server: {
    port: 3000,
    strictPort: false,
    https: true, // Office add-ins require HTTPS for local dev
    proxy: {
      '/detect': {
        target: 'http://localhost:49821',
        changeOrigin: true,
      },
    },
  },
});