import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://server:4000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://server:4000',
        ws: true,
      },
    },
    allowedHosts: ['.monkeycode-ai.online'],
  },
});
