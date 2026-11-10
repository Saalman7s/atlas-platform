import { createServer, type Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createErpClient } from './client'
import { ErpAuthError, ErpNotFoundError, ErpUnavailableError, ErpValidationError } from './errors'

function listen(server: Server): Promise<number> {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (address && typeof address === 'object') resolve(address.port)
    })
  })
}

function close(server: Server | undefined): Promise<void> {
  if (!server) return Promise.resolve()
  return new Promise((resolve) => server.close(() => resolve()))
}

describe('createErpClient', () => {
  let server: Server | undefined

  afterEach(async () => {
    await close(server)
    server = undefined
  })

  it('encodes getList options into querystring, unwraps .data, and sends the site header', async () => {
    let seen: { url?: string; siteHeader?: string } = {}
    server = createServer((req, res) => {
      seen = { url: req.url, siteHeader: req.headers['x-frappe-site-name'] as string | undefined }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ data: [{ name: 'PROJ-1' }] }))
    })
    const port = await listen(server)
    const client = createErpClient({
      baseUrl: `http://127.0.0.1:${port}`,
      host: 'erp.local',
      auth: { apiKey: 'k', apiSecret: 's' },
    })

    const result = await client.getList('Project', {
      fields: ['name', 'status'],
      filters: [['status', '=', 'Open']],
      orderBy: 'modified desc',
      limit: 20,
      start: 10,
    })

    expect(result).toEqual([{ name: 'PROJ-1' }])
    const url = new URL(seen.url ?? '', 'http://x')
    expect(url.pathname).toBe('/api/resource/Project')
    expect(url.searchParams.get('fields')).toBe(JSON.stringify(['name', 'status']))
    expect(url.searchParams.get('filters')).toBe(JSON.stringify([['status', '=', 'Open']]))
    expect(url.searchParams.get('order_by')).toBe('modified desc')
    expect(url.searchParams.get('limit_page_length')).toBe('20')
    expect(url.searchParams.get('limit_start')).toBe('10')
    // fetch/undici treats `Host` as a forbidden header and silently drops it — X-Frappe-Site-Name is
    // the header that actually reaches Frappe for multi-site resolution.
    expect(seen.siteHeader).toBe('erp.local')
  })

  it('unwraps .message for callMethod', async () => {
    server = createServer((req, res) => {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ message: 42 }))
    })
    const port = await listen(server)
    const client = createErpClient({ baseUrl: `http://127.0.0.1:${port}`, auth: { apiKey: 'k', apiSecret: 's' } })
    await expect(client.callMethod('frappe.client.get_count', { doctype: 'Project' }, { httpMethod: 'GET' })).resolves.toBe(42)
  })

  it('maps 401 to ErpAuthError', async () => {
    server = createServer((req, res) => {
      res.writeHead(401, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ message: 'Not permitted' }))
    })
    const port = await listen(server)
    const client = createErpClient({ baseUrl: `http://127.0.0.1:${port}`, auth: { apiKey: 'k', apiSecret: 's' } })
    await expect(client.getDoc('Project', 'PROJ-1')).rejects.toBeInstanceOf(ErpAuthError)
  })

  it('maps 404 to ErpNotFoundError', async () => {
    server = createServer((req, res) => {
      res.writeHead(404, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ message: 'Not found' }))
    })
    const port = await listen(server)
    const client = createErpClient({ baseUrl: `http://127.0.0.1:${port}`, auth: { apiKey: 'k', apiSecret: 's' } })
    await expect(client.getDoc('Project', 'missing')).rejects.toBeInstanceOf(ErpNotFoundError)
  })

  it('maps 417 with double-encoded _server_messages to ErpValidationError with the parsed message', async () => {
    server = createServer((req, res) => {
      res.writeHead(417, { 'content-type': 'application/json' })
      res.end(
        JSON.stringify({
          exc_type: 'ValidationError',
          _server_messages: JSON.stringify([JSON.stringify({ message: 'نام تکراری است', title: 'خطا' })]),
        }),
      )
    })
    const port = await listen(server)
    const client = createErpClient({ baseUrl: `http://127.0.0.1:${port}`, auth: { apiKey: 'k', apiSecret: 's' } })
    const error = await client.insert('Project', { name: 'x' }).catch((err) => err)
    expect(error).toBeInstanceOf(ErpValidationError)
    expect(error.message).toBe('نام تکراری است')
  })

  it('retries a GET on 502 and succeeds on the third call', async () => {
    let calls = 0
    server = createServer((req, res) => {
      calls += 1
      if (calls < 3) {
        res.writeHead(502, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ message: 'Bad Gateway' }))
        return
      }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ data: { name: 'PROJ-1' } }))
    })
    const port = await listen(server)
    const client = createErpClient({ baseUrl: `http://127.0.0.1:${port}`, auth: { apiKey: 'k', apiSecret: 's' } })
    const result = await client.getDoc('Project', 'PROJ-1')
    expect(result).toEqual({ name: 'PROJ-1' })
    expect(calls).toBe(3)
  })

  it('never retries a POST on 502 and throws ErpUnavailableError after exactly one call', async () => {
    let calls = 0
    server = createServer((req, res) => {
      calls += 1
      res.writeHead(502, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ message: 'Bad Gateway' }))
    })
    const port = await listen(server)
    const client = createErpClient({ baseUrl: `http://127.0.0.1:${port}`, auth: { apiKey: 'k', apiSecret: 's' } })
    await expect(client.insert('Project', { name: 'x' })).rejects.toBeInstanceOf(ErpUnavailableError)
    expect(calls).toBe(1)
  })

  it('maps a timeout to ErpUnavailableError', async () => {
    server = createServer((_req, res) => {
      setTimeout(() => res.end(JSON.stringify({ data: {} })), 200)
    })
    const port = await listen(server)
    const client = createErpClient({
      baseUrl: `http://127.0.0.1:${port}`,
      auth: { apiKey: 'k', apiSecret: 's' },
      timeoutMs: 20,
      retries: 0,
    })
    await expect(client.getDoc('Project', 'PROJ-1')).rejects.toBeInstanceOf(ErpUnavailableError)
  })

  it('maps a connection refused to ErpUnavailableError (no retry budget needed)', async () => {
    const client = createErpClient({
      baseUrl: 'http://127.0.0.1:1',
      auth: { apiKey: 'k', apiSecret: 's' },
      retries: 0,
    })
    await expect(client.getDoc('Project', 'PROJ-1')).rejects.toBeInstanceOf(ErpUnavailableError)
  })
})
