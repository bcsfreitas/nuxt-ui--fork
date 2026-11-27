import { createError, defineEventHandler, getRequestHeader, getRequestHost } from 'nuxt/server'
import { refuseRequest } from '../utils/request-guard'

// Every POST/PUT/PATCH/DELETE under `/api/` (theme edit and map, source save, paper CSS, chat, completion)
export default defineEventHandler((event) => {
  const refusal = refuseRequest({
    method: event.req.method,
    path: event.url.pathname,
    host: getRequestHost(event, { xForwardedHost: true }),
    origin: getRequestHeader(event, 'origin'),
    referer: getRequestHeader(event, 'referer'),
    contentType: getRequestHeader(event, 'content-type')
  })
  if (refusal) {
    throw createError(refusal)
  }
})
