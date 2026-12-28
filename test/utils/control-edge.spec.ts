import { describe, it, expect } from 'vitest'
import badge from '../../src/theme/badge'
import button from '../../src/theme/button'
import card from '../../src/theme/card'
import checkbox from '../../src/theme/checkbox'
import kbd from '../../src/theme/kbd'
import radioGroup from '../../src/theme/radio-group'
import separator from '../../src/theme/separator'
import switchTheme from '../../src/theme/switch'
import table from '../../src/theme/table'
import { themeSlots as slots } from './theme-slots'

function classes(...args: Parameters<typeof slots>) {
  return Object.values(slots(...args)).flat()
}

describe('control edge', () => {
  it.each([
    ['Checkbox', checkbox],
    ['RadioGroup', radioGroup]
  ])('%s draws the control shadow only while unchecked', (_, theme) => {
    const base = slots(theme).base!

    expect(base).toEqual(expect.arrayContaining(['ring', 'ring-inset', 'ring-transparent', 'data-[state=unchecked]:shadow-(--ui-shadow-control)']))
    expect(base).not.toContain('shadow-(--ui-shadow-control)')
    expect(base).not.toContain('ring-accented')
  })

  it.each([
    ['Checkbox', checkbox],
    ['RadioGroup', radioGroup]
  ])('%s lets the highlight color replace the control edge', (_, theme) => {
    const base = slots(theme, { color: 'error', highlight: true }).base!

    expect(base).toContain('ring-error')
    expect(base).not.toContain('ring-transparent')
  })

  it('Switch draws its unchecked track edge with the control token in high contrast', () => {
    const base = slots(switchTheme).base!

    expect(base).toContain('border-transparent')
    expect(base).toContain('contrast-more:data-[state=unchecked]:border-control')
  })

  it('Switch keeps the highlight ring next to the control edge', () => {
    const base = slots(switchTheme, { color: 'error', highlight: true }).base!

    expect(base).toContain('ring-error')
    expect(base).toContain('contrast-more:data-[state=unchecked]:border-control')
  })

  it.each(['outline', 'subtle'])('neutral %s Button uses the control edge', (variant) => {
    const base = slots(button, { color: 'neutral', variant }).base!

    expect(base).toEqual(expect.arrayContaining(['ring-transparent', 'shadow-(--ui-shadow-control)']))
    expect(base).not.toContain('ring-accented')
    expect(base).toContain('focus-visible:ring-inverted')
  })

  it.each(['solid', 'soft', 'ghost', 'link'])('neutral %s Button has no control edge', (variant) => {
    expect(classes(button, { color: 'neutral', variant })).not.toContain('shadow-(--ui-shadow-control)')
  })

  it('colored outline Button draws its own color edge', () => {
    const base = slots(button, { color: 'primary', variant: 'outline' }).base!

    expect(base).toContain('control-edge-primary/50')
    expect(base).not.toContain('ring-control')
  })

  it.each([
    ['Badge', badge, { color: 'neutral', variant: 'outline' }],
    ['Badge', badge, { color: 'neutral', variant: 'subtle' }],
    ['Kbd', kbd, { variant: 'outline' }],
    ['Kbd', kbd, { variant: 'subtle' }],
    ['Card', card, { variant: 'outline' }],
    ['Card', card, { variant: 'subtle' }],
    ['Separator', separator, {}],
    ['Table', table, {}]
  ])('%s keeps its decorative seams off the control token (%o)', (_, theme, variants) => {
    const all = classes(theme, variants)

    expect(all.some(cls => /(?:^|:)(?:ring|border|divide)-control$/.test(cls))).toBe(false)
  })
})
