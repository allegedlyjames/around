/* Serves dist/ under /around/, as GitHub Pages does, and checks the published build opens, also offline. */
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { chromium } from 'playwright'
if (!readFileSync('dist/index.html', 'utf8').includes('Content-Security-Policy')) throw new Error('The security policy is missing')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json' }
const server = createServer((q, r) => {
  const f = `dist${new URL(q.url, 'http://x').pathname.replace(/^\/around\//, '/').replace(/\/$/, '/index.html')}`
  if (f.includes('..') || !existsSync(f)) return r.writeHead(404).end()
  r.writeHead(200, { 'Content-Type': types[extname(f)] ?? 'text/plain' }).end(readFileSync(f))
}).listen(4180)
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto('http://localhost:4180/around/')
await page.getByRole('button', { name: 'Look around first' }).click()
await page.getByRole('region', { name: 'Map of Westlock' }).waitFor()
await page.evaluate(() => navigator.serviceWorker.ready)
await page.reload()
await page.getByRole('region', { name: 'Map of Westlock' }).waitFor()
await page.waitForTimeout(500)
if (errors.length) throw new Error(errors.join('\n'))
await page.context().setOffline(true)
await page.reload()
await page.getByRole('region', { name: 'Map of Westlock' }).waitFor()
console.log('Opens under /around/ with the security policy on, and opens offline')
await browser.close()
server.close()
