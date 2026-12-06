import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite is used instead of create-react-app (CRA is deprecated).
// Only variables prefixed with VITE_ are exposed to the browser bundle.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
  },
  preview: {
    port: 3000,
  },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Separate vendor chunks so browsers can cache them independently.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          mui: ['@mui/material', '@emotion/react', '@emotion/styled'],
          data: ['@tanstack/react-query', 'axios'],
        },
      },
    },
  },
});
