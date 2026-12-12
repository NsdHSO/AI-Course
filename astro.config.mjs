import { defineConfig } from 'astro/config';

// GitHub Pages project site: set PAGES_BASE=/AI-Course/ in CI (see
// .github/workflows/pages.yml). Local dev/preview keep the root base '/'.
const base = process.env.PAGES_BASE || '/';

export default defineConfig({
  site: base === '/' ? 'https://ai-course.local' : 'https://nsdhso.github.io',
  base,
  server: { host: true, port: 4321 },
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'auto' },
});
