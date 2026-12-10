import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // web3 1.x depends on Node built-ins (crypto, stream, http, Buffer...). Its prebuilt
      // browser bundle already includes the polyfills, so use that instead of the Node entry.
      // Remove this when upgrading to web3 4.x.
      web3: 'web3/dist/web3.min.js',
    },
  },
  server: {
    port: 3000,
  },
  build: {
    // NOT `build/`: Truffle writes the contract artifacts to build/contracts,
    // and the front-end build empties its output directory.
    outDir: 'dist',
  },
});
