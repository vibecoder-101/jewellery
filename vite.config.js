import { installShop } from './server/api.js';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'closet',
      configureServer(server) {
        installShop(server);
      },
      configurePreviewServer(server) {
        installShop(server, true);
      },
    },
  ],
});
