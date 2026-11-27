import { describe, expect, it } from 'vitest'
import button from '../../../../src/theme/button'
import { getDefaultConfig } from '../../../../src/utils/defaults'
import { createMerge, themeVariantKeys } from './theme-inspect'
import { previewClassName, scopeChips, scopeCovers, scopeOf } from './class-preview'

const theme = button({ theme: { colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'], transitions: true } } as any)
const merge = createMerge(getDefaultConfig().tv.twMergeConfig)

describe('scopeChips', () => {
  it('offers the preview size, variant and color in that order', () => {
    expect(scopeChips(themeVariantKeys(theme), { color: 'primary', variant: 'solid', size: 'md', block: false })).toEqual([
      { key: 'size', value: 'md', label: 'Size MD' },
      { key: 'variant', value: 'solid', label: 'Solid' },
      { key: 'color', value: 'primary', label: 'Primary' }
    ])
  })

  it('leaves out keys the theme does not have or the preview leaves unset', () => {
    const keys = themeVariantKeys(theme).filter(key => key.key !== 'variant')
    expect(scopeChips(keys, { color: undefined, variant: 'solid', size: 'xs' }).map(chip => chip.key)).toEqual(['size'])
  })
})

describe('scopeOf', () => {
  const chips = scopeChips(themeVariantKeys(theme), { color: 'primary', variant: 'solid', size: 'md' })

  it('is empty (every instance) when no chip is on', () => {
    expect(scopeOf(chips, [])).toEqual({})
  })

  it('takes the preview value of each chip that is on', () => {
    expect(scopeOf(chips, ['variant', 'color'])).toEqual({ variant: 'solid', color: 'primary' })
  })
})

describe('scopeCovers', () => {
  it('covers every combination with an empty scope', () => {
    expect(scopeCovers({}, { variant: 'ghost', color: 'error' })).toBe(true)
  })

  it('covers only the combinations with every scoped value', () => {
    const scope = { variant: 'solid', color: 'primary' }
    expect(scopeCovers(scope, { variant: 'solid', color: 'primary', size: 'xs' })).toBe(true)
    expect(scopeCovers(scope, { variant: 'solid', color: 'neutral', size: 'md' })).toBe(false)
    expect(scopeCovers(scope, { variant: 'outline', color: 'primary' })).toBe(false)
  })
})

describe('previewClassName', () => {
  it('swaps the row class for the new one in place', () => {
    expect(previewClassName('inline-flex rounded-md font-medium', 'rounded-md', 'rounded-full', merge)).toBe('inline-flex font-medium rounded-full')
  })

  it('replaces the class that sets the same property when the row class is not on the element', () => {
    expect(previewClassName('inline-flex rounded-sm px-2', 'rounded-md', 'rounded-full', merge)).toBe('inline-flex px-2 rounded-full')
  })

  it('keeps the other classes, modifiers included', () => {
    expect(previewClassName('bg-primary hover:bg-primary/75 text-inverted', 'bg-primary', 'bg-error', merge)).toBe('hover:bg-primary/75 text-inverted bg-error')
  })
})
