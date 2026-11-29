import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { DeckDefinition } from '../contract/types.js'
import { renderDeckHtml } from './browser.js'

export interface PreviewOptions {
  directory?: string
  host?: string
  port?: number
}

export interface PreviewServer {
  server: Server
  host: string
  port: number
  url: string
}

export async function startPreviewServer(deck: DeckDefinition, options: PreviewOptions = {}): Promise<PreviewServer> {
  const html = await renderDeckHtml(deck, { directory: options.directory, showChrome: true })
  const host = options.host ?? '0.0.0.0'
  const requestedPort = options.port ?? 4173
  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://vesp.local').pathname
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }
    if (pathname === '/__vesp/health') {
      response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      response.end(JSON.stringify({ ok: true, slides: deck.slides.length, title: deck.title }))
      return
    }
    if (pathname === '/favicon.ico') {
      response.writeHead(204).end()
      return
    }
    if (pathname !== '/' && pathname !== '/index.html') {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found')
      return
    }
    response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    })
    response.end(request.method === 'HEAD' ? undefined : html)
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(requestedPort, host, () => {
      server.off('error', reject)
      resolve()
    })
  })
  const address = server.address() as AddressInfo
  const displayHost = host === '0.0.0.0' || host === '::' ? 'localhost' : host
  return { server, host, port: address.port, url: `http://${displayHost}:${address.port}` }
}
