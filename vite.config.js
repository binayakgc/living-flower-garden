import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Content Security Policy for the published site. The page may only load its
 * own files and Google Fonts, and may only talk to the free weather service.
 * Even if someone managed to slip code into the page, the browser would refuse
 * to send anything anywhere else. (Added at build time only: the dev server
 * needs a websocket and inline scripts for hot reload.)
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

const securityHeaders = () => ({
  name: 'security-meta',
  apply: 'build',
  transformIndexHtml(html) {
    return html.replace(
      '<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`,
    );
  },
});

// `base: './'` makes the build work on GitHub Pages project sites
// (https://<user>.github.io/living-flower-garden/) and from any sub-folder.
export default defineConfig({
  plugins: [react(), securityHeaders()],
  base: './',
  build: { outDir: 'dist', sourcemap: false },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
