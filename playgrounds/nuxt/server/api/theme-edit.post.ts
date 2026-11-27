import { createError, defineEventHandler, readBody, useRuntimeConfig } from 'nuxt/server'
import { evaluateThemeBuffer } from '../utils/theme-buffer'
import { applyThemeEdit, ThemeEditError } from '../utils/theme-edit'
import type { ThemeEditRequest } from '../utils/theme-edit'

// Returns the theme text with one class swapped at a scope; never writes (saving goes through `PUT /api/source`)
export default defineEventHandler(async (event) => {
  const body = await readBody<Partial<ThemeEditRequest> & { route?: string, content?: string }>(event)
  const config = useRuntimeConfig() as unknown as Parameters<typeof evaluateThemeBuffer>[1]
  const { theme, map } = await evaluateThemeBuffer(body, config)
  const { content, part, from, to, scope, replaceToo, source } = body

  try {
    return applyThemeEdit({ code: content!, map, theme }, { part: part!, from: from!, to: to!, scope: scope ?? {}, replaceToo: replaceToo === true, source })
  } catch (error) {
    if (error instanceof ThemeEditError) {
      throw createError({ status: error.status, message: error.message })
    }
    throw error
  }
})
