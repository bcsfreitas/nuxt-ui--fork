export interface GuardedRequest {
  method: string
  path: string
  /** `Host` (or the forwarded host behind a proxy) */
  host?: string
  origin?: string
  referer?: string
  contentType?: string
}

export interface Refusal {
  status: 403 | 415
  message: string
}

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]'])

function parse(url: string) {
  try {
    return new URL(url)
  } catch {
    return undefined
  }
}

// Same host and port, or both on loopback (`localhost` and `127.0.0.1` name the same server) with the same port
function sameOrigin(source: string, host: string | undefined) {
  const from = parse(source)
  const to = host ? parse(`http://${host}`) : undefined
  if (!from || !to || !['http:', 'https:'].includes(from.protocol)) {
    return false
  }
  if (from.host.toLowerCase() === to.host.toLowerCase()) {
    return true
  }
  return LOOPBACK.has(from.hostname) && LOOPBACK.has(to.hostname) && from.port === to.port
}

function isJson(contentType: string | undefined) {
  return contentType?.split(';')[0]!.trim().toLowerCase() === 'application/json'
}

/**
 * Refuses an `/api/*` request that writes or evaluates when it comes from another origin (403) or is not JSON (415).
 * A browser cannot send JSON cross-origin without a CORS preflight, which these routes never grant, so a page on
 * another site cannot reach them; requests with neither `Origin` nor `Referer` (curl, scripts) pass the origin check.
 */
export function refuseRequest(request: GuardedRequest): Refusal | undefined {
  if (!WRITE_METHODS.has(request.method.toUpperCase()) || !request.path.startsWith('/api/')) {
    return undefined
  }
  const source = request.origin ?? request.referer
  if (source !== undefined && !sameOrigin(source, request.host)) {
    return { status: 403, message: 'Cross-origin request refused' }
  }
  if (!isJson(request.contentType)) {
    return { status: 415, message: 'Content-Type must be application/json' }
  }
  return undefined
}
