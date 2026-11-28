import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, /api is forwarded to the backend running on your machine.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:5000' } },
});
