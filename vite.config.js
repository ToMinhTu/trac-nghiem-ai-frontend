import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { createHandler } from './mock/server.js';

const mockApi = {
  name: 'mock-api',
  configureServer: (server) => { server.middlewares.use('/api', createHandler()); },
};

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), command === 'serve' && mode === 'mock' && mockApi],
  // Chuyển /api sang backend hoặc API giả ở cổng 3000, nên không cần cấu hình CORS.
  server: { proxy: { '/api': 'http://localhost:3000' } },
}));
