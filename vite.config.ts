import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/* GitHub Pages can't send security headers, so the published page carries its own policy. */
const policy = (api: string): Plugin => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', injectTo: 'head-prepend', attrs: { 'http-equiv': 'Content-Security-Policy', content: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: ${api}; font-src 'self'; connect-src 'self' ${api}; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'` } },
    { tag: 'meta', injectTo: 'head-prepend', attrs: { name: 'referrer', content: 'no-referrer' } },
  ],
})

export default defineConfig(({ mode }) => ({ base: './', plugins: [react(), tailwindcss(), policy(loadEnv(mode, process.cwd(), 'VITE_').VITE_SUPABASE_URL ?? '')] }))
