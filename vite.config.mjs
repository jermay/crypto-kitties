import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
  },
  build: {
    // NOT `build/`: Truffle writes the contract artifacts to build/contracts,
    // and the front-end build empties its output directory.
    outDir: 'dist',
  },
});
