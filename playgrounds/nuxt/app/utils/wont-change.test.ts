import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import button from '../../../../src/theme/button'
import * as fieldGroup from '../../../../src/theme/field-group'
import * as controlGeometry from '../../../../src/theme/utils/control-geometry'
import { buildThemeSourceMap } from '../../server/utils/theme-source-map'
import { comboLabel, editTarget, wontChange, wontChangeText } from './wont-change'

const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error']
const theme = button({ theme: { colors, transitions: true } } as any)
const themeDir = fileURLToPath(new URL('../../../../src/theme/', import.meta.url))
const map = buildThemeSourceMap({
  id: 'button',
  code: readFileSync(`${themeDir}button.ts`, 'utf8'),
  evaluated: theme as Record<string, unknown>,
  modules: { './field-group': fieldGroup, './utils/control-geometry': controlGeometry },
  themeFiles: readdirSync(themeDir, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.ts'))
    .map(file => ({ id: file.replaceAll('\\', '/').replace(/\.ts$/, ''), code: readFileSync(themeDir + file, 'utf8') }))
})

const neutralFill = { part: 'base', from: 'bg-inverted', source: 'compound:36', to: 'bg-error' }

describe('editTarget', () => {
  it('writes a scope with several keys to a new compound when the matching one comes from a .map()', () => {
    const edit = { part: 'base', from: 'rounded-md', source: 'slot', to: 'rounded-full', scope: { variant: 'solid', color: 'primary' } }

    expect(editTarget(theme, edit, map)).toBe('compound:new')
    expect(editTarget(theme, { ...edit, scope: { variant: 'solid', color: 'neutral' } }, map)).toBe('compound:36')
  })

  it('writes an unscoped edit to the slot when it holds the property, else to the row\'s rule', () => {
    expect(editTarget(theme, { part: 'base', from: 'font-medium', source: 'slot', to: 'font-bold', scope: {} }, map)).toBe('slot')
    expect(editTarget(theme, { ...neutralFill, scope: {} }, map)).toBe('compound:36')
  })

  it('writes one key to that variant value', () => {
    expect(editTarget(theme, { ...neutralFill, scope: { color: 'neutral' } }, map)).toBe('variant:color=neutral')
  })
})

describe('wontChange', () => {
  it('lists the combinations of the scope a narrower rule keeps on its own class', () => {
    const result = wontChange(theme, { ...neutralFill, scope: { color: 'neutral' } }, { map })

    expect(result.rules.map(rule => [rule.source, rule.class, rule.inside])).toEqual([
      ['compound:36', 'bg-inverted', true],
      ['compound:37', 'bg-default', true],
      ['compound:38', 'bg-elevated', true],
      ['compound:39', 'bg-elevated', true]
    ])
    expect(result.labels).toEqual(['Solid · Neutral', 'Outline · Neutral', 'Soft · Neutral', 'Subtle · Neutral'])
    expect(result.replaceable).toBe(true)
  })

  it('is empty when nothing narrower sets the property', () => {
    const radius = 'rounded-[var(--ui-button-frame-radius,var(--ui-button-radius))]'

    expect(wontChange(theme, { part: 'base', from: radius, source: 'slot', to: 'rounded-full', scope: {} }, { map }).labels).toEqual([])
    expect(wontChange(theme, { part: 'base', from: 'bg-inverted', source: 'compound:36', to: 'bg-error', scope: { variant: 'solid', color: 'neutral' } }, { map }).labels).toEqual([])
  })

  it('names a rule that also reaches instances outside the scope by its own conditions', () => {
    const result = wontChange(theme, { part: 'base', from: '[--px:calc(var(--py)_+_--spacing(1))]', source: 'slot', to: '[--px:--spacing(4)]', scope: { size: 'md' } }, { map })

    expect(result.rules).toEqual([expect.objectContaining({ source: 'compound:42', inside: false })])
    expect(result.labels).toEqual(['Square'])
  })

  it('cannot replace too when a narrower rule inside the scope holds a locked class', () => {
    const result = wontChange(theme, { ...neutralFill, scope: { variant: 'solid' } }, { map })

    expect(result.labels).toEqual(['Solid · Primary', 'Solid · Secondary', 'Solid · Success', 'Solid · Info', 'Solid · Warning', 'Solid · Neutral'])
    expect(result.replaceable).toBe(false)
  })

  it('leaves out the rules an applied Replace too already rewrote', () => {
    const result = wontChange(theme, { ...neutralFill, scope: { color: 'neutral' } }, { map, done: ['compound:36', 'compound:37', 'compound:38', 'compound:39'] })

    expect(result.labels).toEqual([])
  })
})

describe('comboLabel', () => {
  it('names variant, color and size first, then booleans by key', () => {
    expect(comboLabel(theme, { color: 'primary', variant: 'solid' })).toBe('Solid · Primary')
    expect(comboLabel(theme, { block: true, size: 'sm' })).toBe('Size SM · Block')
    expect(comboLabel(theme, { loading: true, leading: false })).toBe('No leading · Loading')
    expect(comboLabel(theme, { color: ['primary', 'error'] })).toBe('Primary / Error')
  })
})

describe('wontChangeText', () => {
  it('names the first two combinations and counts the rest', () => {
    expect(wontChangeText(['Solid · Neutral'])).toBe('Solid · Neutral won\'t change')
    expect(wontChangeText(['Solid · Neutral', 'Outline · Neutral', 'Soft · Neutral', 'Subtle · Neutral'])).toBe('Solid · Neutral, Outline · Neutral +2 more won\'t change')
  })
})
