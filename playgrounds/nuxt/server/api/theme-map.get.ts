import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { createJiti } from 'jiti'
import { createError, defineEventHandler, getQuery, useRuntimeConfig } from 'nuxt/server'
import { parseSync } from 'oxc-parser'
import { resolveSourceFile } from '../utils/source-file'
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

async function loadRelativeImports(file: string, code: string) {
  const modules: Record<string, Record<string, unknown>> = {}
  for (const statement of parseSync(file, code).module.staticImports) {
    const request = statement.moduleRequest.value
    if (request.startsWith('.') && statement.entries.some(entry => !entry.isType)) {
      modules[request] = await jiti.import<Record<string, unknown>>(resolve(dirname(file), request))
    }
  }
  return modules
}

async function loadThemeFiles(themeDir: string) {
  const root = resolve(themeDir)
  const files = (await readdir(root, { recursive: true })).filter(file => file.endsWith('.ts'))
  return Promise.all(files.map(async file => ({
    id: file.replaceAll(sep, '/').replace(/\.ts$/, ''),
    code: await readFile(join(root, file), 'utf8')
  })))
}

export default defineEventHandler(async (event) => {
  const { route } = getQuery(event)
  const config = useRuntimeConfig()
  const { file, relative } = resolveSourceFile({ route, kind: 'theme' }, config)
  const { paperCss } = config as unknown as { paperCss: { buildDir: string } }

  const id = relative.replace(/^src\/theme\//, '').replace(/\.ts$/, '')
  const code = await readFile(file, 'utf8')
  const [evaluated, modules, themeFiles] = await Promise.all([
    loadEvaluatedTheme(paperCss.buildDir, id),
    loadRelativeImports(file, code),
    loadThemeFiles(config.themeDir)
  ])

  try {
    return buildThemeSourceMap({ id, code, evaluated, modules, themeFiles })
  } catch (error) {
    throw createError({ status: 422, message: error instanceof Error ? error.message : 'Theme not readable' })
  }
})
