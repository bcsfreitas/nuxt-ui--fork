import { pascalCase } from 'scule'

export interface DesignTarget {
  /** Route slug, e.g. `content/content-navigation` */
  slug: string
  /** Component name, e.g. `ContentNavigation` */
  name: string
  /** Theme module id, as in `#build/ui/<module>` */
  module: string
  /** Theme file relative to the repo root */
  themePath: string
}

const PREFIX = '/components/'
const SLUG = /^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/

// Same mapping as `server/utils/source-file.ts`, so the panel and the source route agree on the theme
export function resolveDesignTarget(path: string): DesignTarget | undefined {
  if (!path.startsWith(PREFIX)) {
    return
  }

  const slug = path.slice(PREFIX.length).replace(/\/$/, '')
  if (!SLUG.test(slug)) {
    return
  }

  const module = slug.split('/').pop()!
  return { slug, name: pascalCase(module), module, themePath: `src/theme/${slug}.ts` }
}
