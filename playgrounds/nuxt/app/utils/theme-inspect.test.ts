import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createTV } from 'tailwind-variants'
import { describe, expect, it, vi } from 'vitest'
import button from '../../../../src/theme/button'
import container from '../../../../src/theme/container'
import contentNavigation from '../../../../src/theme/content/content-navigation'
import fileUpload from '../../../../src/theme/file-upload'
import * as fieldGroup from '../../../../src/theme/field-group'
import * as controlGeometry from '../../../../src/theme/utils/control-geometry'
import { getDefaultConfig } from '../../../../src/utils/defaults'
import { buildThemeSourceMap } from '../../server/utils/theme-source-map'
import { allCombos, classLabel, createMerge, defaultCombo, findSourceClass, isPlainUtility, previewCombo, resolvePart, sortClassRows, sortVariantKeys, summarizeParts, themeParts, themeVariantKeys, variesFor } from './theme-inspect'
import type { PreviewCombo } from './theme-inspect'

const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error']
const theme = button({ theme: { colors, transitions: true } } as any)
const tv = createTV(getDefaultConfig().tv)
const merge = createMerge(getDefaultConfig().tv.twMergeConfig)

describe('resolvePart', () => {
  it('lists the Base classes of a md solid primary button with their label and source', () => {
    const rows = resolvePart(theme, 'base', { size: 'md', variant: 'solid', color: 'primary' })

    expect(rows.map(row => [row.label, row.class, row.source])).toEqual([
      ['Radius', 'rounded-[var(--ui-button-frame-radius,var(--ui-button-radius))]', 'slot'],
      ['Radius', '[--ui-button-radius:var(--radius-md)]', 'slot'],
      ['Radius', 'supports-[height:1lh]:[--ui-button-radius:min(var(--ui-radius)_*_100,_var(--ui-radius)_+_(1lh_-_1rem)_/_4_+_var(--py))]', 'slot'],
      ['Weight', 'font-medium', 'slot'],
      ['Other', 'inline-flex', 'slot'],
      ['Other', 'items-center', 'slot'],
      ['Padding', 'py-(--py)', 'slot'],
      ['Padding', 'px-(--px)', 'slot'],
      ['Padding', '[--px:calc(var(--py)_+_--spacing(1))]', 'slot'],
      ['Padding', 'supports-[(height:1cap)_and_(height:1lh)]:[--px:calc(var(--py)_+_(1lh_-_1cap)_/_2)]', 'slot'],
      ['Disabled', 'disabled:cursor-not-allowed', 'slot'],
      ['Disabled', 'aria-disabled:cursor-not-allowed', 'slot'],
      ['Disabled', 'disabled:opacity-75', 'slot'],
      ['Disabled', 'aria-disabled:opacity-75', 'slot'],
      ['Motion', 'transition-colors', 'slot'],
      ['Padding', '[--py:--spacing(1.5)]', 'variant:size=md'],
      ['Other', '[--ui-control-icon-size:--spacing(5)]', 'variant:size=md'],
      ['Text size', 'text-sm', 'variant:size=md'],
      ['Gap', 'gap-1.5', 'variant:size=md'],
      ['Text', 'text-inverted', 'compound:0'],
      ['Fill', 'bg-primary', 'compound:0'],
      ['Hover', 'hover:bg-primary/75', 'compound:0'],
      ['Pressed', 'active:bg-primary/75', 'compound:0'],
      ['Disabled', 'disabled:bg-primary', 'compound:0'],
      ['Disabled', 'aria-disabled:bg-primary', 'compound:0'],
      ['Focus', 'outline-primary/25', 'compound:0'],
      ['Focus', 'focus-visible:outline-3', 'compound:0']
    ])
    expect(rows.every(row => row.part === 'base')).toBe(true)
  })

  it('drops a class a narrower rule overrides and keeps the winner with its source', () => {
    const classes = resolvePart(theme, 'base', { size: 'md', variant: 'solid', color: 'primary', square: true })

    expect(classes).not.toContainEqual(expect.objectContaining({ class: '[--px:calc(var(--py)_+_--spacing(1))]' }))
    expect(classes).toContainEqual({ label: 'Padding', class: '[--px:var(--py)]', source: 'compound:42', part: 'base' })
  })

  it('reads a per-slot variant value for its part only', () => {
    expect(resolvePart(theme, 'trailingIcon', { block: true }).filter(row => row.source !== 'slot')).toEqual([
      { label: 'Inset', class: 'ms-auto', source: 'variant:block=true', part: 'trailingIcon' }
    ])
    expect(resolvePart(theme, 'label', { block: true })).toEqual([
      { label: 'Other', class: 'truncate', source: 'slot', part: 'label' }
    ])
  })

  it('falls back to defaultVariants for keys the combination leaves out', () => {
    expect(resolvePart(theme, 'base', {})).toEqual(resolvePart(theme, 'base', { size: 'md', variant: 'solid', color: 'primary' }))
  })

  it('matches boolean compound variants against boolean props', () => {
    expect(resolvePart(theme, 'leadingIcon', { loading: true, leading: true }).at(-1)).toEqual(
      { label: 'Motion', class: 'animate-spin', source: 'compound:43', part: 'leadingIcon' }
    )
    expect(resolvePart(theme, 'leadingIcon', { loading: true, leading: false }).map(row => row.class)).not.toContain('animate-spin')
  })

  it('gives every part of every combination the exact classes the component renders', () => {
    const ui = tv(theme as any)
    const keys = themeVariantKeys(theme)
    let combos: PreviewCombo[] = [{}]
    for (const { key, values } of keys.filter(key => !key.boolean)) {
      combos = combos.flatMap(combo => [undefined, ...values].map(value => ({ ...combo, [key]: value })))
    }
    // Each combination also gets one of the 3^n unset / on / off boolean settings, cycling through all of them
    const flags = keys.filter(key => key.boolean)
    combos = combos.map((combo, index) => ({
      ...combo,
      ...Object.fromEntries(flags.map((flag, position) => [flag.key, [undefined, true, false][Math.floor(index / 3 ** position) % 3]]))
    }))

    expect(combos.length).toBe(3 * 8 * 7 * 6)
    for (const combo of combos) {
      const slots = ui(combo) as unknown as Record<string, () => string | undefined>
      for (const part of themeParts(theme)) {
        expect(resolvePart(theme, part, combo, merge).map(row => row.class).join(' '), `${part} ${JSON.stringify(combo)}`).toBe(slots[part]!() ?? '')
      }
    }
  })
})

describe('summarizeParts', () => {
  it('lists every slot with its human name and class count for the combination', () => {
    expect(summarizeParts(theme, { size: 'md', variant: 'solid', color: 'primary' })).toEqual([
      { part: 'base', label: 'Base', count: 27 },
      { part: 'label', label: 'Label', count: 1 },
      { part: 'leadingIcon', label: 'Leading icon', count: 6 },
      { part: 'leadingAvatar', label: 'Leading avatar', count: 1 },
      { part: 'trailingIcon', label: 'Trailing icon', count: 6 }
    ])
  })
})

describe('themeParts', () => {
  it('lists the theme slots, without a base slot the theme does not have', () => {
    expect(themeParts(contentNavigation({ theme: { colors, transitions: true } } as any)).slice(0, 3)).toEqual(['root', 'content', 'list'])
  })

  it('gives a slotless theme a single base part', () => {
    expect(themeParts(container)).toEqual(['base'])
    expect(resolvePart(container, 'base', {}).map(row => row.class)).toContain('max-w-(--ui-container)')
  })
})

describe('themeVariantKeys', () => {
  it('lists each variant key with its values, boolean kind and default', () => {
    const keys = themeVariantKeys(theme)

    expect(keys.map(key => key.key)).toEqual(['fieldGroup', 'color', 'variant', 'size', 'block', 'square', 'leading', 'trailing', 'loading', 'active'])
    expect(keys.find(key => key.key === 'color')).toEqual({
      key: 'color',
      values: ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'],
      boolean: false,
      default: 'primary'
    })
    expect(keys.find(key => key.key === 'fieldGroup')).toEqual({ key: 'fieldGroup', values: ['horizontal', 'vertical'], boolean: false })
    expect(keys.find(key => key.key === 'active')).toEqual({ key: 'active', values: ['true', 'false'], boolean: true })
  })

  it('starts the preview at defaultVariants with booleans off', () => {
    expect(defaultCombo(theme)).toEqual({
      fieldGroup: undefined,
      color: 'primary',
      variant: 'solid',
      size: 'md',
      block: false,
      square: false,
      leading: false,
      trailing: false,
      loading: false,
      active: false
    })
  })
})

describe('previewCombo', () => {
  it('keeps the props the theme knows and fills the rest from defaults', () => {
    expect(previewCombo(theme, { color: 'neutral', size: 'xl', loading: true, label: 'Save', variant: 'glass', block: 'yes' })).toEqual({
      ...defaultCombo(theme),
      color: 'neutral',
      size: 'xl',
      loading: true
    })
  })
})

describe('classLabel', () => {
  it.each([
    ['bg-primary/10', 'Fill'],
    ['text-highlighted', 'Text'],
    ['text-xs', 'Text size'],
    ['text-2xl', 'Text size'],
    ['text-center', 'Other'],
    ['hover:bg-elevated', 'Hover'],
    ['dark:hover:disabled:bg-transparent', 'Hover'],
    ['rounded-full', 'Radius'],
    ['rounded', 'Radius'],
    ['p-2', 'Padding'],
    ['px-(--px)', 'Padding'],
    ['gap-x-2', 'Gap'],
    ['font-semibold', 'Weight'],
    ['font-mono', 'Other'],
    ['focus-visible:ring-2', 'Focus'],
    ['transition-colors', 'Motion'],
    ['size-5', 'Size'],
    ['ms-auto', 'Inset'],
    ['-me-1', 'Inset'],
    ['shrink-0', 'Shrink'],
    ['supports-[height:1lh]:[--x:1px]', 'Other'],
    ['outline-primary/25', 'Focus'],
    ['inline-flex', 'Other'],
    ['pointer-events-none', 'Other']
  ])('%s → %s', (cls, label) => {
    expect(classLabel(cls)).toBe(label)
  })
})

describe('findSourceClass', () => {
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
  const rows = resolvePart(theme, 'base', { size: 'md', variant: 'solid', color: 'primary' })
  const row = (cls: string) => rows.find(row => row.class === cls)!

  it('finds a literal class where the theme file writes it', () => {
    expect(findSourceClass(map, row('font-medium'))).toMatchObject({ kind: 'literal', class: 'font-medium' })
  })

  it('reports a helper class as locked', () => {
    expect(findSourceClass(map, row('px-(--px)'))).toMatchObject({ kind: 'locked', helper: 'controlPadding' })
  })

  it('finds every row of the combination', () => {
    expect(rows.filter(row => !findSourceClass(map, row))).toEqual([])
  })
})

describe('themeParts size slots', () => {
  it('leaves out slots that hold a size for a child component instead of classes', () => {
    expect(themeParts(theme)).toEqual(['base', 'label', 'leadingIcon', 'leadingAvatar', 'trailingIcon'])
    expect(summarizeParts(theme, {}).map(part => part.part)).not.toContain('leadingAvatarSize')
  })

  it('keeps a slot named like a size when it holds classes', () => {
    expect(themeParts(fileUpload({ theme: { colors, transitions: true } } as any))).toContain('fileSize')
  })
})

describe('allCombos', () => {
  it('crosses every value of the non-boolean keys, unset included for keys without a default', () => {
    const combos = allCombos(theme)

    expect(new Set(combos.map(combo => combo.fieldGroup))).toEqual(new Set([undefined, 'horizontal', 'vertical']))
    expect(new Set(combos.map(combo => combo.size))).toEqual(new Set(['xs', 'sm', 'md', 'lg', 'xl']))
    expect(new Set(combos.map(combo => `${combo.variant} ${combo.color}`)).size).toBe(6 * 7)
  })

  it('varies only the keys that give the part classes, the others stay at their default', () => {
    const base = allCombos(theme, 'base')
    const leadingIcon = allCombos(theme, 'leadingIcon')

    expect(base.length).toBe(3 * 7 * 6 * 5 * 2 * 2)
    expect(new Set(base.map(combo => `${combo.block} ${combo.square}`))).toEqual(new Set(['false false', 'false true', 'true false', 'true true']))
    expect(base.every(combo => combo.loading === false && combo.leading === false && combo.active === false)).toBe(true)
    expect(leadingIcon).toHaveLength(4)
    expect(leadingIcon).toContainEqual({ fieldGroup: undefined, color: 'primary', variant: 'solid', size: 'md', block: false, square: false, leading: true, trailing: false, loading: true, active: false })
    expect(allCombos(theme, 'label')).toEqual([defaultCombo(theme)])
  })

  it('gives a theme without variants its single default combination', () => {
    expect(allCombos(container)).toEqual([{}])
  })
})

describe('variesFor', () => {
  const rows = resolvePart(theme, 'base', { size: 'md', variant: 'solid', color: 'primary' }, merge)
  const row = (cls: string) => rows.find(row => row.class === cls)!

  it('marks a property that resolves to another class in some combination', () => {
    expect(variesFor(theme, 'base', row('text-sm'), merge)).toBe(true)
    expect(variesFor(theme, 'base', row('bg-primary'), merge)).toBe(true)
    expect(variesFor(theme, 'base', row('gap-1.5'), merge)).toBe(true)
  })

  it('leaves a property that every combination resolves to the same class', () => {
    expect(variesFor(theme, 'base', row('font-medium'), merge)).toBe(false)
    expect(variesFor(theme, 'base', row('inline-flex'), merge)).toBe(false)
    expect(variesFor(theme, 'base', row('rounded-[var(--ui-button-frame-radius,var(--ui-button-radius))]'), merge)).toBe(false)
  })

  it('does not count combinations where the property is absent', () => {
    const icon = resolvePart(theme, 'leadingIcon', { loading: true, leading: true }, merge).find(row => row.class === 'animate-spin')!

    expect(variesFor(theme, 'leadingIcon', icon, merge)).toBe(false)
  })

  it('answers from memory for the same theme and part', () => {
    // A copy is a new cache key, so the first pass computes every row
    const fresh = { ...theme }
    const counted = vi.fn(merge)
    const first = rows.map(each => variesFor(fresh, 'base', each, counted))
    expect(counted.mock.calls.length).toBeGreaterThan(0)

    counted.mockClear()
    const second = rows.map(each => variesFor(fresh, 'base', each, counted))
    expect(counted).not.toHaveBeenCalled()
    expect(second).toEqual(first)
  })
})

describe('sortVariantKeys', () => {
  it('puts Color, Variant and Size first, then theme order, Field group last', () => {
    const keys = ['fieldGroup', 'size', 'variant', 'block', 'color', 'square'].map(key => ({ key }))
    expect(sortVariantKeys(keys).map(({ key }) => key)).toEqual(['color', 'variant', 'size', 'block', 'square', 'fieldGroup'])
  })

  it('orders the Button keys', () => {
    expect(sortVariantKeys(themeVariantKeys(theme)).map(({ key }) => key).slice(0, 3)).toEqual(['color', 'variant', 'size'])
    expect(sortVariantKeys(themeVariantKeys(theme)).at(-1)?.key).toBe('fieldGroup')
  })
})

describe('classLabel for designers', () => {
  it.each([
    ['active:bg-primary/75', 'Pressed'],
    ['disabled:opacity-75', 'Disabled'],
    ['aria-disabled:cursor-not-allowed', 'Disabled'],
    ['dark:disabled:bg-transparent', 'Disabled'],
    ['outline-primary/25', 'Focus'],
    ['focus-visible:outline-3', 'Focus'],
    ['[--ui-button-radius:var(--radius-md)]', 'Radius'],
    ['supports-[height:1lh]:[--ui-button-radius:min(var(--ui-radius)_*_100,_var(--ui-radius))]', 'Radius'],
    ['[--py:--spacing(1.5)]', 'Padding'],
    ['supports-[(height:1cap)_and_(height:1lh)]:[--px:calc(var(--py)_+_(1lh_-_1cap)_/_2)]', 'Padding'],
    ['[--ui-control-icon-size:--spacing(5)]', 'Other'],
    ['supports-[height:1lh]:inline-flex', 'Other']
  ])('%s → %s', (cls, label) => {
    expect(classLabel(cls)).toBe(label)
  })
})

describe('sortClassRows', () => {
  it('orders rows by label and keeps render order within a label', () => {
    const rows = ['Other', 'Fill', 'Hover', 'Radius', 'Fill', 'Text'].map((label, index) => ({ label: label as ReturnType<typeof classLabel>, index }))
    expect(sortClassRows(rows).map(row => `${row.label}${row.index}`)).toEqual(['Fill1', 'Fill4', 'Text5', 'Radius3', 'Hover2', 'Other0'])
  })

  it('leaves Fill first and Other last for Button Base', () => {
    const rows = sortClassRows(resolvePart(theme, 'base', defaultCombo(theme), merge))
    expect(rows[0]?.label).toBe('Fill')
    expect(rows.at(-1)?.label).toBe('Other')
    expect(rows.filter(row => row.label === 'Other').length).toBeLessThan(10)
  })
})

describe('isPlainUtility', () => {
  it.each([
    ['rounded-md', true],
    ['rounded-[var(--ui-button-frame-radius,var(--ui-button-radius))]', true],
    ['[--ui-button-radius:var(--radius-md)]', false],
    ['supports-[height:1lh]:[--x:1px]', false],
    ['dark:bg-elevated', false]
  ])('%s → %s', (cls, plain) => {
    expect(isPlainUtility(cls)).toBe(plain)
  })
})
