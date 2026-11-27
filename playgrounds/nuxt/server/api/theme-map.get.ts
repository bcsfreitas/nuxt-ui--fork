import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { createJiti } from 'jiti'
import { createError, defineEventHandler, getQuery, useRuntimeConfig } from 'nuxt/server'
import { resolveSourceFile } from '../utils/source-file'
import { loadRelativeImports, loadThemeFiles, themeIdOf } from '../utils/theme-buffer'
import { buildThemeSourceMap } from '../utils/theme-source-map'

// No module cache, so an edited theme or helper is read again on the next request
const jiti = createJiti(import.meta.url, { moduleCache: false })

// The theme as the page evaluates it: `#build/ui/<id>.ts`, which in `--uiDev` imports `src/theme/<id>.ts` with the module options
async function loadEvaluatedTheme(buildDir: string, id: string) {
  const root = resolve(buildDir, 'ui')
  const file = join(root, `${id}.ts`)
  if (!file.startsWith(root + sep) || !existsSync(file)) {
    throw createError({ status: 404, message: 'Theme not built' })
  }
  return await jiti.import<Record<string, any>>(file, { default: true })
}

export default defineEventHandler(async (event) => {
  const { route } = getQuery(event)
  const config = useRuntimeConfig()
  const { file, relative } = resolveSourceFile({ route, kind: 'theme' }, config)
  const { paperCss } = config as unknown as { paperCss: { buildDir: string } }

  const id = themeIdOf(relative)
  const code = await readFile(file, 'utf8')
  const [evaluated, modules, themeFiles] = await Promise.all([
    loadEvaluatedTheme(paperCss.buildDir, id),
    loadRelativeImports(file, code, config.themeDir),
    loadThemeFiles(config.themeDir)
  ])

  try {
    return buildThemeSourceMap({ id, code, evaluated, modules, themeFiles })
  } catch (error) {
    throw createError({ status: 422, message: error instanceof Error ? error.message : 'Theme not readable' })
  }
})
