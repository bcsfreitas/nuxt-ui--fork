import { defineEventHandler, readBody, useRuntimeConfig } from 'nuxt/server'
import { evaluateThemeBuffer } from '../utils/theme-buffer'

// The evaluated theme and source map of an unsaved Theme buffer, so the Design tab can follow it; never writes
export default defineEventHandler(async (event) => {
  const body = await readBody<{ route?: string, content?: string }>(event)
  const config = useRuntimeConfig() as unknown as Parameters<typeof evaluateThemeBuffer>[1]
  const { theme, map } = await evaluateThemeBuffer(body, config, { sharedWith: true })
  return { theme, map }
})
