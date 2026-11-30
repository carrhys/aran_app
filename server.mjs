import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'

const port = Number(process.env.PORT ?? 3000)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535')
const uiFile = process.env.ARAN_UI_FILE
if (uiFile && (!isAbsolute(uiFile) || !/\.html$/iu.test(uiFile) || !(await stat(uiFile)).isFile())) {
  throw new Error('ARAN_UI_FILE must point to an existing HTML file using an absolute path')
}

const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', woff2: 'font/woff2' }
const securityHeaders = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()',
}
const standalonePolicy = "default-src 'none'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
const localHosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`])
const bundledUi = fileURLToPath(new URL('./dist/aran.html', import.meta.url))

const server = createServer(async (request, response) => {
  for (const [name, value] of Object.entries(securityHeaders)) response.setHeader(name, value)
  if (uiFile && !localHosts.has(request.headers.host)) {
    response.writeHead(403).end()
    return
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }

  const path = request.url?.split('?', 1)[0]
  const asset = /^\/assets\/[\w.-]+\.(js|css|woff2)$/.exec(path ?? '')
  const entry = path === '/' || path === '/index.html'
  const reactPreview = path === '/react'
  if (!entry && !reactPreview && !asset) {
    response.writeHead(404).end()
    return
  }

  const file = entry ? uiFile || bundledUi : fileURLToPath(new URL(`./dist${reactPreview ? '/index.html' : path}`, import.meta.url))
  const info = await stat(file).catch(() => undefined)
  if (!info?.isFile()) {
    response.writeHead(404).end()
    return
  }
  if (entry) response.setHeader('Content-Security-Policy', standalonePolicy)
  response.writeHead(200, {
    'Content-Type': types[entry || reactPreview ? 'html' : asset[1]],
    'Content-Length': info.size,
    'Cache-Control': entry || reactPreview ? 'no-store' : 'public, max-age=31536000, immutable',
  })
  if (request.method === 'HEAD') {
    response.end()
    return
  }
  const stream = createReadStream(file)
  stream.on('error', () => response.destroy())
  response.on('close', () => stream.destroy())
  stream.pipe(response)
})

server.listen(port, uiFile ? '127.0.0.1' : '0.0.0.0', () => {
  console.log(`ARAN ${uiFile ? 'standalone UI' : 'app'} listening at http://localhost:${port}`)
})
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => server.close())
