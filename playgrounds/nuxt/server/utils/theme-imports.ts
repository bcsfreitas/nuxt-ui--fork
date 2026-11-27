import { dirname, resolve, sep } from 'node:path'
import { parseSync } from 'oxc-parser'

/** Packages a theme may import by name (the ones `src/theme` uses) */
export const THEME_PACKAGES = ['defu']

/**
 * The imports of a Theme buffer that evaluating it must not load: a relative import (or re-export) that resolves
 * outside `themeDir`, a package other than `THEME_PACKAGES`, any dynamic `import()`. Type-only imports are erased
 * before evaluation, so they are allowed (`import type { ModuleOptions } from '../module'`).
 */
export function forbiddenImports(file: string, code: string, themeDir: string) {
  const root = resolve(themeDir)
  const { module } = parseSync(file, code)
  const allowed = (request: string) => request.startsWith('.')
    ? resolve(dirname(file), request).startsWith(root + sep)
    : THEME_PACKAGES.includes(request)

  const forbidden: string[] = []
  for (const statement of module.staticImports) {
    const typeOnly = statement.entries.length > 0 && statement.entries.every(entry => entry.isType)
    if (!typeOnly && !allowed(statement.moduleRequest.value)) {
      forbidden.push(statement.moduleRequest.value)
    }
  }
  for (const statement of module.staticExports) {
    for (const entry of statement.entries) {
      if (entry.moduleRequest && !entry.isType && !allowed(entry.moduleRequest.value)) {
        forbidden.push(entry.moduleRequest.value)
      }
    }
  }
  for (const statement of module.dynamicImports) {
    forbidden.push(code.slice(statement.moduleRequest.start, statement.moduleRequest.end))
  }
  return [...new Set(forbidden)]
}
