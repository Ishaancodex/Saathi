import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/ask-saathi-api': {
        target: 'http://localhost:4310',
        rewrite: (path) => path.replace(/^\/ask-saathi-api/, ''),
        changeOrigin: true,
      },
    },
  },
});
