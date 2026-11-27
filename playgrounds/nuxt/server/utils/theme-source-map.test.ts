import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import button from '../../../../src/theme/button'
import card from '../../../../src/theme/card'
import * as input from '../../../../src/theme/input'
import select from '../../../../src/theme/select'
import * as fieldGroup from '../../../../src/theme/field-group'
import * as controlGeometry from '../../../../src/theme/utils/control-geometry'
import { buildThemeSourceMap } from './theme-source-map'
import type { ThemeClass, ThemeSourceMap } from './theme-source-map'

const themeDir = fileURLToPath(new URL('../../../../src/theme/', import.meta.url))
const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error']

const themeFiles = readdirSync(themeDir, { recursive: true, encoding: 'utf8' })
  .filter(file => file.endsWith('.ts'))
  .map(file => file.replaceAll('\\', '/'))
  .map(file => ({ id: file.replace(/\.ts$/, ''), code: readFileSync(themeDir + file, 'utf8') }))

function mapOf(id: string, evaluated: unknown, modules: Record<string, Record<string, unknown>> = {}) {
  return buildThemeSourceMap({
    id,
    code: readFileSync(`${themeDir}${id}.ts`, 'utf8'),
    evaluated: evaluated as Record<string, unknown>,
    modules,
    themeFiles
  })
}

function layer(map: ThemeSourceMap, source: string, part: string) {
  const found = map.layers.find(entry => entry.source === source && entry.part === part)
  expect(found, `${source} ${part}`).toBeDefined()
  return found!
}

function classIn(map: ThemeSourceMap, source: string, part: string, name: string): ThemeClass {
  const found = layer(map, source, part).classes.find(entry => entry.class === name)
  expect(found, `${source} ${part} ${name}`).toBeDefined()
  return found!
}

describe('button theme (with shared helpers)', () => {
  const evaluated = button({ theme: { colors, transitions: true } } as never)
  const map = mapOf('button', evaluated, {
    './utils/control-geometry': controlGeometry,
    './field-group': fieldGroup
  })

  it('reports the theme path', () => {
    expect(map.path).toBe('src/theme/button.ts')
  })

  it('locates a literal slot class', () => {
    expect(classIn(map, 'slot', 'base', 'rounded-[var(--ui-button-frame-radius,var(--ui-button-radius))]')).toEqual({
      class: 'rounded-[var(--ui-button-frame-radius,var(--ui-button-radius))]',
      kind: 'literal',
      line: 9,
      column: 8,
      start: expect.any(Number),
      end: expect.any(Number)
    })
    expect(classIn(map, 'slot', 'base', 'items-center')).toMatchObject({ kind: 'literal', line: 11, column: 32 })
    expect(classIn(map, 'slot', 'label', 'truncate')).toMatchObject({ kind: 'literal', line: 16 })
  })

  it('keeps the literal of a conditional class', () => {
    expect(classIn(map, 'slot', 'base', 'transition-colors')).toMatchObject({ kind: 'literal', line: 14 })
  })

  it('gives offsets that point at the class in the file', () => {
    const code = readFileSync(`${themeDir}button.ts`, 'utf8')
    for (const entry of map.layers.flatMap(item => item.classes).filter(item => item.kind === 'literal')) {
      expect(code.slice(entry.start, entry.end)).toBe(entry.class)
    }
  })

  it('locks controlPadding classes and names the helper', () => {
    for (const name of ['py-(--py)', 'px-(--px)', '[--px:calc(var(--py)_+_--spacing(1))]']) {
      expect(classIn(map, 'slot', 'base', name)).toMatchObject({ kind: 'locked', helper: 'controlPadding', expression: 'controlPadding', line: 12 })
    }
  })

  it('locks a helper call', () => {
    expect(classIn(map, 'slot', 'base', '[--ui-button-radius:var(--radius-md)]')).toMatchObject({
      kind: 'locked',
      helper: 'controlRadius',
      expression: 'controlRadius(\'--ui-button-radius\')',
      line: 10
    })
  })

  it('lists the themes sharing a helper', () => {
    expect(map.helpers.controlPadding).toEqual({
      from: 'src/theme/utils/control-geometry.ts',
      sharedWith: ['badge', 'input', 'input-number', 'tabs']
    })
    expect(map.helpers.fieldGroupVariant?.from).toBe('src/theme/field-group.ts')
  })

  it('splits a template into literal parts and helper parts', () => {
    expect(classIn(map, 'variant:size=xs', 'base', 'text-xs')).toMatchObject({ kind: 'literal', template: true, line: 38 })
    expect(classIn(map, 'variant:size=xs', 'base', 'gap-1')).toMatchObject({ kind: 'literal', template: true, line: 38 })
    expect(classIn(map, 'variant:size=xs', 'base', '[--py:--spacing(1)]')).toMatchObject({ kind: 'locked', helper: 'controlPy', expression: '${controlPy.xs}' })
    expect(layer(map, 'variant:size=xs', 'base').layer).toBe('variant:size=xs:base')
  })

  it('names a string variant value without a part and skips empty values', () => {
    expect(layer(map, 'variant:fieldGroup=horizontal', 'base').layer).toBe('variant:fieldGroup=horizontal')
    expect(layer(map, 'variant:block=true', 'trailingIcon').layer).toBe('variant:block=true:trailingIcon')
    expect(map.layers.find(item => item.source === 'variant:square=true')).toBeUndefined()
  })

  it('locks the variants spread from another theme', () => {
    expect(classIn(map, 'variant:fieldGroup=horizontal', 'base', 'focus-visible:z-[1]')).toMatchObject({
      kind: 'locked',
      helper: 'fieldGroupVariant'
    })
  })

  it('indexes compounds like the evaluated theme', () => {
    const compounds = evaluated.compoundVariants as Array<Record<string, unknown>>
    const neutralSolid = compounds.findIndex(item => item.color === 'neutral' && item.variant === 'solid')
    expect(classIn(map, `compound:${neutralSolid}`, 'base', 'bg-inverted')).toMatchObject({ kind: 'literal', line: 112 })
    expect(layer(map, `compound:${neutralSolid}`, 'base').layer).toBe(`compound:${neutralSolid}`)

    const square = compounds.findIndex(item => item.square === true)
    expect(classIn(map, `compound:${square}`, 'base', '[--px:var(--py)]')).toMatchObject({ kind: 'locked', helper: 'controlPaddingSquare' })

    const spin = compounds.findIndex(item => item.loading === true && item.leading === true)
    expect(layer(map, `compound:${spin}`, 'leadingIcon')).toMatchObject({ layer: `compound:${spin}:leadingIcon` })
    expect(classIn(map, `compound:${spin}`, 'leadingIcon', 'animate-spin')).toMatchObject({ kind: 'literal' })
  })

  it('locks the per-color classes of a mapped compound', () => {
    const compounds = evaluated.compoundVariants as Array<Record<string, unknown>>
    const successSoft = compounds.findIndex(item => item.color === 'success' && item.variant === 'soft')
    const found = layer(map, `compound:${successSoft}`, 'base')
    expect(found.repeat).toBe(true)
    expect(found.classes.find(item => item.class === 'bg-success/10')).toMatchObject({ kind: 'locked', helper: null, expression: 'bg-${color}/10' })
    expect(found.classes.find(item => item.class === 'focus-visible:outline-3')).toMatchObject({ kind: 'literal', template: true })
  })

  it('maps every evaluated class exactly once', () => {
    const compounds = evaluated.compoundVariants as Array<Record<string, unknown>>
    expect(map.layers.filter(item => item.source.startsWith('compound:')).map(item => item.source)).toHaveLength(compounds.length)
    const base = layer(map, 'slot', 'base').classes.map(item => item.class)
    expect(base).toEqual((evaluated.slots.base as Array<string | false>).filter(Boolean).join(' ').split(/\s+/))
  })
})

describe('select theme (merged over another theme)', () => {
  const evaluated = select({ theme: { colors, transitions: true } } as never)
  const map = mapOf('select', evaluated, {
    './input': input,
    './field-group': fieldGroup
  })

  it('locates its own classes, even inside a slot function', () => {
    expect(classIn(map, 'slot', 'base', 'rounded-(--ui-frame-radius)')).toMatchObject({ kind: 'literal', line: 11 })
    expect(classIn(map, 'slot', 'placeholder', 'text-dimmed')).toMatchObject({ kind: 'literal', line: 13 })
  })

  it('locks what comes from the base theme and names it', () => {
    expect(classIn(map, 'slot', 'leadingIcon', 'text-dimmed')).toMatchObject({ kind: 'locked', helper: 'input', expression: 'input(options)' })
    expect(map.helpers.input?.from).toBe('src/theme/input.ts')
    expect(map.helpers.input?.sharedWith).toContain('textarea')
  })
})

describe('card theme (no helpers)', () => {
  const map = mapOf('card', card)

  it('has every class literal', () => {
    const all = map.layers.flatMap(item => item.classes)
    expect(all.length).toBeGreaterThan(0)
    expect(all.every(item => item.kind === 'literal')).toBe(true)
    expect(map.helpers).toEqual({})
  })

  it('locates slot and variant classes', () => {
    expect(classIn(map, 'slot', 'root', 'rounded-3xl')).toMatchObject({ kind: 'literal', line: 3, column: 12 })
    expect(classIn(map, 'variant:variant=solid', 'title', 'text-inverted')).toMatchObject({ kind: 'literal', line: 14, column: 17 })
    expect(layer(map, 'variant:variant=solid', 'title').at).toMatchObject({ line: 14 })
  })
})
