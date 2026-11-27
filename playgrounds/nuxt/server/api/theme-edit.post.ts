import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { createJiti } from 'jiti'
import { createError, defineEventHandler, readBody, useRuntimeConfig } from 'nuxt/server'
import { parseSync } from 'oxc-parser'
import { resolveSourceFile } from '../utils/source-file'
import { applyThemeEdit, ThemeEditError } from '../utils/theme-edit'
import type { ThemeEditRequest } from '../utils/theme-edit'
import { buildThemeSourceMap } from '../utils/theme-source-map'

const jiti = createJiti(import.meta.url, { moduleCache: false })

interface ThemeUtils {
  applyDefaultVariants: (result: any, defaultVariants?: unknown) => any
  applyUnstyled: (result: any, unstyled?: boolean) => any
  applyPrefixToObject: (result: any, prefix?: string) => any
}

// The module options `#build/ui/<id>.ts` passes the theme in `--uiDev` (`const options = { … }`)
async function readModuleOptions(buildDir: string, id: string) {
  const root = resolve(buildDir, 'ui')
  const file = join(root, `${id}.ts`)
  if (!file.startsWith(root + sep) || !existsSync(file)) {
    throw createError({ status: 404, message: 'Theme not built' })
  }
  const code = await readFile(file, 'utf8')
  for (const statement of parseSync(file, code).program.body) {
    const declarator = statement.type === 'VariableDeclaration' ? statement.declarations[0] : undefined
    if (declarator?.id.type === 'Identifier' && declarator.id.name === 'options' && declarator.init) {
      return JSON.parse(code.slice(declarator.init.start, declarator.init.end)) as Record<string, any>
    }
  }
  throw createError({ status: 404, message: 'Theme not built in --uiDev mode' })
}

// The buffer evaluated as the page would evaluate the file once saved: relative imports resolve next to the theme file
async function evaluateBuffer(file: string, code: string, options: Record<string, any>, themeDir: string) {
  const module = await jiti.evalModule(code, { filename: file, async: true }) as { default?: unknown }
  const utils = await jiti.import<ThemeUtils>(resolve(themeDir, '../utils/theme'))
  const template = module.default
  let theme = typeof template === 'function' ? template(options) : template
  theme = utils.applyDefaultVariants(theme, options.theme?.defaultVariants)
  theme = utils.applyUnstyled(theme, options.theme?.unstyled)
  return utils.applyPrefixToObject(theme, options.theme?.prefix) as Record<string, any>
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

// Returns the theme text with one class swapped at a scope; never writes (saving goes through `PUT /api/source`)
export default defineEventHandler(async (event) => {
  const body = await readBody<Partial<ThemeEditRequest> & { route?: string, content?: string }>(event)
  const config = useRuntimeConfig()
  const { file, relative } = resolveSourceFile({ route: body?.route, kind: 'theme' }, config)
  const { content, part, from, to, scope, replaceToo, source } = body ?? {}
  if (typeof content !== 'string') {
    throw createError({ status: 400, message: 'Content is required' })
  }

  const { paperCss } = config as unknown as { paperCss: { buildDir: string } }
  const id = relative.replace(/^src\/theme\//, '').replace(/\.ts$/, '')
  const options = await readModuleOptions(paperCss.buildDir, id)

  let theme: Record<string, any>
  let map: ReturnType<typeof buildThemeSourceMap>
  try {
    const [evaluated, modules] = await Promise.all([
      evaluateBuffer(file, content, options, config.themeDir),
      loadRelativeImports(file, content)
    ])
    theme = evaluated
    map = buildThemeSourceMap({ id, code: content, evaluated, modules, themeFiles: [] })
  } catch (error) {
    throw createError({ status: 422, message: error instanceof Error ? error.message : 'Theme not readable' })
  }

  try {
    return applyThemeEdit({ code: content, map, theme }, { part: part!, from: from!, to: to!, scope: scope ?? {}, replaceToo: replaceToo === true, source })
  } catch (error) {
    if (error instanceof ThemeEditError) {
      throw createError({ status: error.status, message: error.message })
    }
    throw error
  }
})
