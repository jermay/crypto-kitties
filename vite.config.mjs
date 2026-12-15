import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
  },
  build: {
    // `dist/`, not Vite's default `build/`, which held the old Truffle contract artifacts.
    outDir: 'dist',
  },
});
