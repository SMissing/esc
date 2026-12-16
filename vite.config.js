import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/esc/',
  server: {
    host: '0.0.0.0', // reachable from the TV and tablet on the local network
    port: 5173,
  },
  test: {
    environment: 'node',
  },
});
