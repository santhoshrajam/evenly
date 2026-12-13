import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The proxy forwards same-site API calls to the backend. We drop the browser's Origin header
// so the backend's CORS list doesn't block them when the app is opened through a share link.
const toApi = (extra = {}) => ({
  target: 'http://localhost:5000',
  configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
  ...extra,
});

// In development the API runs on :5000; Vite proxies /api, /uploads and websockets to it
// so the browser talks to a single origin (no CORS issues, cookies/headers just work).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    allowedHosts: true, // allow opening the dev server through a temporary share link (tunnel)
    proxy: {
      '/api': toApi(),
      '/uploads': toApi(),
      '/socket.io': toApi({ ws: true }),
    },
  },
});
