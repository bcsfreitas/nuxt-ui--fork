import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { forbiddenImports } from './theme-imports'

const themeDir = fileURLToPath(new URL('../../../../src/theme', import.meta.url))
const file = `${themeDir}/button.ts`
const nested = `${themeDir}/content/content-navigation.ts`

describe('forbiddenImports', () => {
  it('allows the imports themes use', () => {
    const code = [
      `import type { ModuleOptions } from '../module'`,
      `import { defuFn } from 'defu'`,
      `import { controlPadding } from './utils/control-geometry'`,
      `import input from './input'`,
      `export default {}`
    ].join('\n')
    expect(forbiddenImports(file, code, themeDir)).toEqual([])
    expect(forbiddenImports(nested, `import type { ModuleOptions } from '../../module'\nimport card from '../card'\nexport default {}`, themeDir)).toEqual([])
  })

  it('refuses relative imports outside src/theme', () => {
    expect(forbiddenImports(file, `import { name } from '../module'\nexport default {}`, themeDir)).toEqual(['../module'])
    expect(forbiddenImports(file, `import '../../playgrounds/nuxt/nuxt.config'\nexport default {}`, themeDir)).toEqual(['../../playgrounds/nuxt/nuxt.config'])
    expect(forbiddenImports(file, `export * from '../utils/theme'`, themeDir)).toEqual(['../utils/theme'])
  })

  it('refuses packages other than the ones themes use, and dynamic imports', () => {
    expect(forbiddenImports(file, `import { execSync } from 'node:child_process'\nexport default {}`, themeDir)).toEqual(['node:child_process'])
    expect(forbiddenImports(file, `export default await import('./input')`, themeDir)).toEqual([`'./input'`])
  })
})
