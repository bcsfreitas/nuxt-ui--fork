import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { createJiti } from 'jiti'
import { createError } from 'nuxt/server'
import { parseSync } from 'oxc-parser'
import { resolveSourceFile } from './source-file'
import { forbiddenImports } from './theme-imports'
import { buildThemeSourceMap } from './theme-source-map'
import type { ThemeSourceMap } from './theme-source-map'

// No module cache, so an edited theme or helper is read again on the next request
const jiti = createJiti(import.meta.url, { moduleCache: false })

interface ThemeUtils {
  applyDefaultVariants: (result: any, defaultVariants?: unknown) => any
  applyUnstyled: (result: any, unstyled?: boolean) => any
  applyPrefixToObject: (result: any, prefix?: string) => any
}

interface ThemeConfig {
  pagesDir: string
  componentsDir: string
  themeDir: string
  playgroundDir: string
  paperCss: { buildDir: string }
}

export interface ThemeBuffer {
  /** Theme id, `button` or `content/content-navigation` */
  id: string
  /** Absolute path of the theme file the buffer stands for */
  file: string
  /** The buffer evaluated with the module options, as the page would evaluate it once saved */
  theme: Record<string, any>
  /** `buildThemeSourceMap` of the buffer */
  map: ThemeSourceMap
}

/** `src/theme/content/content-navigation.ts` → `content/content-navigation` */
export function themeIdOf(relative: string) {
  return relative.replace(/^src\/theme\//, '').replace(/\.ts$/, '')
}

// The module options `#build/ui/<id>.ts` passes the theme in `--uiDev` (`const options = { … }`)
export async function readModuleOptions(buildDir: string, id: string) {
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

/** The modules a theme's value imports by a relative path (type-only imports left out), keyed by request; only inside `themeDir` */
export async function loadRelativeImports(file: string, code: string, themeDir: string) {
  const root = resolve(themeDir)
  const modules: Record<string, Record<string, unknown>> = {}
  for (const statement of parseSync(file, code).module.staticImports) {
    const request = statement.moduleRequest.value
    if (request.startsWith('.') && statement.entries.some(entry => !entry.isType)) {
      const target = resolve(dirname(file), request)
      if (!target.startsWith(root + sep)) {
        throw createError({ status: 400, message: `Import outside src/theme: ${request}` })
      }
      modules[request] = await jiti.import<Record<string, unknown>>(target)
    }
  }
  return modules
}

/** Every theme file as `{ id, code }`, for the helpers' `sharedWith` */
export async function loadThemeFiles(themeDir: string) {
  const root = resolve(themeDir)
  const files = (await readdir(root, { recursive: true })).filter(file => file.endsWith('.ts'))
  return Promise.all(files.map(async file => ({
    id: file.replaceAll(sep, '/').replace(/\.ts$/, ''),
    code: await readFile(join(root, file), 'utf8')
  })))
}

// Relative imports resolve next to the theme file
async function evaluate(file: string, code: string, options: Record<string, any>, themeDir: string) {
  const module = await jiti.evalModule(code, { filename: file, async: true }) as { default?: unknown }
  const utils = await jiti.import<ThemeUtils>(resolve(themeDir, '../utils/theme'))
  const template = module.default
  let theme = typeof template === 'function' ? template(options) : template
  theme = utils.applyDefaultVariants(theme, options.theme?.defaultVariants)
  theme = utils.applyUnstyled(theme, options.theme?.unstyled)
  return utils.applyPrefixToObject(theme, options.theme?.prefix) as Record<string, any>
}

/**
 * Evaluates the Theme buffer of a `/components/<slug>` route and builds its source map. Dev only, same guards as
 * `/api/source?kind=theme`. 400 invalid route or content, 404 no theme or not built, 422 the buffer does not
 * parse or evaluate.
 */
export async function evaluateThemeBuffer(body: { route?: unknown, content?: unknown } | undefined, config: ThemeConfig, { sharedWith = false } = {}): Promise<ThemeBuffer> {
  const { file, relative } = resolveSourceFile({ route: body?.route, kind: 'theme' }, config)
  const content = body?.content
  if (typeof content !== 'string') {
    throw createError({ status: 400, message: 'Content is required' })
  }
  const forbidden = forbiddenImports(file, content, config.themeDir)
  if (forbidden.length) {
    throw createError({ status: 400, message: `Imports not allowed in a theme: ${forbidden.join(', ')}` })
  }

  const id = themeIdOf(relative)
  const [options, themeFiles] = await Promise.all([
    readModuleOptions(config.paperCss.buildDir, id),
    sharedWith ? loadThemeFiles(config.themeDir) : []
  ])

  try {
    const [theme, modules] = await Promise.all([
      evaluate(file, content, options, config.themeDir),
      loadRelativeImports(file, content, config.themeDir)
    ])
    return { id, file, theme, map: buildThemeSourceMap({ id, code: content, evaluated: theme, modules, themeFiles }) }
  } catch (error) {
    throw createError({ status: 422, message: error instanceof Error ? error.message : 'Theme not readable' })
  }
}
