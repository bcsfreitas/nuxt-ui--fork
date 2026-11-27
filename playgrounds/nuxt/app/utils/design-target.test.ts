import { describe, expect, it } from 'vitest'
import { resolveDesignTarget } from './design-target'

describe('resolveDesignTarget', () => {
  it('maps a component page to its name, theme module and theme file', () => {
    expect(resolveDesignTarget('/components/button')).toEqual({
      slug: 'button',
      name: 'Button',
      module: 'button',
      themePath: 'src/theme/button.ts'
    })
  })

  it('pascal-cases kebab names and ignores a trailing slash', () => {
    expect(resolveDesignTarget('/components/select-menu/')).toEqual({
      slug: 'select-menu',
      name: 'SelectMenu',
      module: 'select-menu',
      themePath: 'src/theme/select-menu.ts'
    })
  })

  it('keeps nested folders in the theme path and uses the last segment for the module', () => {
    expect(resolveDesignTarget('/components/content/content-navigation')).toEqual({
      slug: 'content/content-navigation',
      name: 'ContentNavigation',
      module: 'content-navigation',
      themePath: 'src/theme/content/content-navigation.ts'
    })
  })

  it('has no target on the home page and outside component pages', () => {
    expect(resolveDesignTarget('/')).toBeUndefined()
    expect(resolveDesignTarget('/paper')).toBeUndefined()
    expect(resolveDesignTarget('/components')).toBeUndefined()
    expect(resolveDesignTarget('/components/')).toBeUndefined()
  })

  it('rejects slugs the source route would refuse', () => {
    expect(resolveDesignTarget('/components/../server')).toBeUndefined()
    expect(resolveDesignTarget('/components/Button')).toBeUndefined()
    expect(resolveDesignTarget('/components/button//label')).toBeUndefined()
  })
})
