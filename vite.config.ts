import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
  ],
  server: {
    port: 5173,       // 🔒 Freeze the frontend on port 5173
    strictPort: true, // 🛑 Fail instead of shifting to 5174 if the port is busy
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001', // 🎯 Your Express Backend
        changeOrigin: true,
      },
    },
  },
});