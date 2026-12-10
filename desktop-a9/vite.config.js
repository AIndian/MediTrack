import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Electron loads the built page from file://, where response headers do not apply,
// so the production build gets a strict Content-Security-Policy <meta> tag instead.
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'";

const productionCsp = {
  name: 'meditrack-production-csp',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }
  ]
};

export default defineConfig({
  plugins: [react(), productionCsp],
  base: './',
  build: { outDir: 'dist' }
});
