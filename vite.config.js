import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        tee: resolve(__dirname, 'products/all-we-need-vintage-oversized-tee/index.html'),
        shirt: resolve(__dirname, 'products/money-rose-resort-shirt/index.html'),
        longsleeve: resolve(__dirname, 'products/stack-in-silence-arch-longsleeve/index.html'),
      },
    },
  },
});
