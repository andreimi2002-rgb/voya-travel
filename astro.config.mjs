// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Site static (output implicit „static”) în dist/, fără adaptor Netlify — portabil pe orice hosting.
// React este folosit numai pentru componentele interactive (configuratorul), încărcate ca „islands”.
export default defineConfig({
  integrations: [react()],
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  server: { port: 4321, host: true },
  devToolbar: { enabled: false },
});
