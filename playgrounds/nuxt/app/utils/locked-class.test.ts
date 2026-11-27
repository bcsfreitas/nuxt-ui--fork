import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import button from '../../../../src/theme/button'
import * as fieldGroup from '../../../../src/theme/field-group'
import * as controlGeometry from '../../../../src/theme/utils/control-geometry'
import { buildThemeSourceMap } from '../../server/utils/theme-source-map'
import { findSourceClass, resolvePart } from './theme-inspect'
import { lockedHint } from './locked-class'

const themeDir = fileURLToPath(new URL('../../../../src/theme/', import.meta.url))
const theme = button({ theme: { colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'], transitions: true } } as any)
const map = buildThemeSourceMap({
  id: 'button',
  code: readFileSync(`${themeDir}button.ts`, 'utf8'),
  evaluated: theme as Record<string, unknown>,
  modules: { './field-group': fieldGroup, './utils/control-geometry': controlGeometry },
  themeFiles: readdirSync(themeDir, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.ts'))
    .map(file => ({ id: file.replaceAll('\\', '/').replace(/\.ts$/, ''), code: readFileSync(themeDir + file, 'utf8') }))
})
const combo = { size: 'md', variant: 'solid', color: 'primary' }
const source = (part: string, cls: string) => findSourceClass(map, resolvePart(theme, part, combo).find(row => row.class === cls)!)

describe('lockedHint', () => {
  it('names the components sharing the helper and the line to open', () => {
    expect(lockedHint(map, source('base', 'px-(--px)'))).toEqual({ sharedWith: ['Badge', 'Input', 'InputNumber', 'Tabs'], line: 12 })
  })

  it('locks the leading icon size and inset from the shared icon helper', () => {
    expect(lockedHint(map, source('leadingIcon', 'ms-(--ui-control-icon-inset)'))).toMatchObject({ line: 17 })
    expect(lockedHint(map, source('leadingIcon', 'ms-(--ui-control-icon-inset)'))!.sharedWith.length).toBeGreaterThan(0)
  })

  it('gives a class computed without a named helper only its line', () => {
    const cls = map.layers.flatMap(layer => layer.classes).find(cls => cls.kind === 'locked' && cls.helper === null)!

    expect(lockedHint(map, cls)).toEqual({ sharedWith: [], line: cls.line })
  })

  it('leaves literal classes unlocked', () => {
    expect(lockedHint(map, source('base', 'font-medium'))).toBeUndefined()
    expect(lockedHint(map, undefined)).toBeUndefined()
  })
})
