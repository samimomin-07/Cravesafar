import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config — keep it simple. The PWA bits (manifest + service worker)
// live in /public and are registered in src/main.tsx.
export default defineConfig({
  plugins: [react()],
});
