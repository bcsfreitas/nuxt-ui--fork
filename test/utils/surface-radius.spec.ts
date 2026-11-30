import { readFileSync } from 'node:fs'
import { join } from 'pathe'
import { describe, it, expect } from 'vitest'
import { createTV } from 'tailwind-variants'
import blogPost from '../../src/theme/blog-post'
import card from '../../src/theme/card'
import drawer from '../../src/theme/drawer'
import modal from '../../src/theme/modal'
import pageCard from '../../src/theme/page-card'
import pageCta from '../../src/theme/page-cta'
import pricingPlan from '../../src/theme/pricing-plan'
import slideover from '../../src/theme/slideover'
import { getDefaultConfig } from '../../src/utils/defaults'
import { themeSlots as slots } from './theme-slots'

const options = { theme: { colors: ['primary', 'error'], transitions: true } } as any

// Resolves a slot with the library's own tailwind-merge config, as components do at runtime
function mergedSlot(theme: object | ((options: any) => object), slot: string, variants: Record<string, unknown>, extra: string): string[] {
  const config = typeof theme === 'function' ? theme(options) : theme
  const tv = createTV(getDefaultConfig().tv as any)
  const result = tv(config as any)(variants) as unknown as Record<string, (props?: any) => string>
  return result[slot]!({ class: extra }).split(' ')
}

const roundedClass = (c: string) => /^rounded(?:-|$)/.test(c)

const surfaces: [string, Parameters<typeof slots>[0], string, Record<string, unknown>][] = [
  ['Card', card, 'root', {}],
  ['Modal', modal, 'content', { fullscreen: false }],
  ['PageCard', pageCard, 'root', {}],
  ['BlogPost', blogPost, 'root', {}],
  ['PricingPlan', pricingPlan, 'root', {}],
  ['PageCTA', pageCta, 'root', {}],
  ['Slideover inset', slideover, 'content', { inset: true, side: 'right' }],
  ['Drawer inset', drawer, 'content', { inset: true, direction: 'bottom' }]
]

describe('surface corner', () => {
  it('defines the corner once as a theme token on the Card radius', () => {
    const css = readFileSync(join(__dirname, '../../src/runtime/index.css'), 'utf-8')
    const themeBlock = css.slice(css.indexOf('@theme default {'), css.indexOf('}', css.indexOf('@theme default {')))

    expect(themeBlock).toContain('--radius-surface: var(--radius-3xl);')
  })

  it.each(surfaces)('%s rounds with the surface token', (_, theme, slot, variants) => {
    const classes = slots(theme, variants)[slot]!

    expect(classes.filter(roundedClass)).toEqual(['rounded-surface'])
  })

  it.each(surfaces)('%s lets a consumer `rounded-*` win over the surface token', (_, theme, slot, variants) => {
    expect(mergedSlot(theme, slot, variants, 'rounded-md').filter(roundedClass)).toEqual(['rounded-md'])
    expect(mergedSlot(theme, slot, variants, 'rounded-none').filter(roundedClass)).toEqual(['rounded-none'])
  })

  it('keeps the fullscreen Modal square', () => {
    expect(slots(modal, { fullscreen: true }).content!.filter(roundedClass)).toEqual([])
  })

  it.each(['top', 'right', 'bottom', 'left'])('keeps the edge-docked Slideover (%s) square', (side) => {
    expect(slots(slideover, { side, inset: false }).content!.filter(roundedClass)).toEqual([])
  })

  it.each([
    ['top', 'rounded-b-lg'],
    ['right', 'rounded-l-lg'],
    ['bottom', 'rounded-t-lg'],
    ['left', 'rounded-r-lg']
  ])('keeps the edge-docked Drawer (%s) on its open-edge radius', (direction, radius) => {
    expect(slots(drawer, { direction, inset: false }).content!.filter(roundedClass)).toEqual([radius])
  })

  it.each(['ghost', 'naked'])('gives the edge-touching BlogPost %s image the surface corner (concentric at zero inset)', (variant) => {
    expect(slots(blogPost, { variant }).header!.filter(roundedClass)).toEqual(['rounded-surface'])
  })
})
