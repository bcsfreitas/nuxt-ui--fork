import { describe, expect, it } from 'vitest'
import { refuseRequest } from './request-guard'
import type { GuardedRequest } from './request-guard'

const json = 'application/json'

function request(overrides: Partial<GuardedRequest>): GuardedRequest {
  return { method: 'POST', path: '/api/theme-edit', host: 'localhost:3527', contentType: json, ...overrides }
}

describe('refuseRequest', () => {
  it('lets same-origin JSON through', () => {
    expect(refuseRequest(request({ origin: 'http://localhost:3527' }))).toBeUndefined()
    expect(refuseRequest(request({ origin: 'http://localhost:3527', contentType: 'application/json; charset=utf-8' }))).toBeUndefined()
    expect(refuseRequest(request({ method: 'PUT', path: '/api/source', origin: 'http://localhost:3527' }))).toBeUndefined()
  })

  it('accepts another loopback name on the same port', () => {
    expect(refuseRequest(request({ origin: 'http://127.0.0.1:3527' }))).toBeUndefined()
    expect(refuseRequest(request({ origin: 'http://[::1]:3527', host: '127.0.0.1:3527' }))).toBeUndefined()
  })

  it('refuses a foreign Origin with 403', () => {
    expect(refuseRequest(request({ origin: 'https://review.invalid' }))?.status).toBe(403)
    expect(refuseRequest(request({ origin: 'http://localhost:3456' }))?.status).toBe(403)
    expect(refuseRequest(request({ origin: 'null' }))?.status).toBe(403)
    expect(refuseRequest(request({ origin: 'http://localhost.evil.test:3527' }))?.status).toBe(403)
  })

  it('falls back to Referer when Origin is absent', () => {
    expect(refuseRequest(request({ referer: 'https://review.invalid/page' }))?.status).toBe(403)
    expect(refuseRequest(request({ referer: 'http://localhost:3527/components/button' }))).toBeUndefined()
  })

  it('refuses a form body with 415, even from the same origin', () => {
    expect(refuseRequest(request({ origin: 'http://localhost:3527', contentType: 'application/x-www-form-urlencoded' }))?.status).toBe(415)
    expect(refuseRequest(request({ contentType: 'text/plain' }))?.status).toBe(415)
    expect(refuseRequest(request({ contentType: undefined }))?.status).toBe(415)
  })

  it('reports the foreign origin before the body type', () => {
    expect(refuseRequest(request({ origin: 'https://review.invalid', contentType: 'application/x-www-form-urlencoded' }))?.status).toBe(403)
  })

  it('leaves reads and non-API paths alone', () => {
    expect(refuseRequest(request({ method: 'GET', origin: 'https://review.invalid', contentType: undefined }))).toBeUndefined()
    expect(refuseRequest(request({ path: '/components/button', contentType: undefined }))).toBeUndefined()
  })
})
