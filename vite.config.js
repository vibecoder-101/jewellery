import { cpSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { installShop } from './server/api.js';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  build: { copyPublicDir: false },
  plugins: [
    {
      name: 'publish-storefront-assets',
      writeBundle({ dir }) {
        for (const item of readdirSync('public')) {
          if (item !== 'Images_from_client')
            cpSync(resolve('public', item), resolve(dir, item), {
              recursive: true,
            });
        }
      },
    },
    react(),
    tailwindcss(),
    {
      name: 'closet',
      configureServer(server) {
        server.middlewares.use('/Images_from_client', (_req, res) => {
          res.statusCode = 404;
          res.end();
        });
        installShop(server);
      },
      configurePreviewServer(server) {
        installShop(server, true);
      },
    },
  ],
});
