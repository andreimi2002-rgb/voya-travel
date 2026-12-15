import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Build static standard (dist/), portabil pe orice furnizor de hosting.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: false },
  build: { target: 'es2022', sourcemap: false },
});
