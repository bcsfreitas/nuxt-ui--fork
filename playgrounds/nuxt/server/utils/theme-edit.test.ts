import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { createJiti } from 'jiti'
import { tv } from 'tailwind-variants'
import { describe, expect, it } from 'vitest'
import * as fieldGroup from '../../../../src/theme/field-group'
import * as controlGeometry from '../../../../src/theme/utils/control-geometry'
import * as helpers from './__fixtures__/theme-edit/helpers'
import { applyThemeEdit, ThemeEditError } from './theme-edit'
import type { ThemeEditRequest } from './theme-edit'
import { buildThemeSourceMap } from './theme-source-map'

const fixtureDir = fileURLToPath(new URL('./__fixtures__/theme-edit/', import.meta.url))
const rootDir = fileURLToPath(new URL('../../../../', import.meta.url))
const buttonFile = `${rootDir}src/theme/button.ts`
const jiti = createJiti(import.meta.url, { moduleCache: false })

function fixture(name: string) {
  return readFileSync(`${fixtureDir}${name}.ts`, 'utf8')
}

// Evaluates the text like the route does, so a test can chain edits on an unsaved buffer
function edit(name: string, code: string, request: ThemeEditRequest) {
  const module = jiti.evalModule(code, { filename: `${fixtureDir}${name}.ts`, async: false }) as { default: Record<string, any> }
  const theme = module.default
  const map = buildThemeSourceMap({ id: name, code, evaluated: theme, modules: { './helpers': helpers }, themeFiles: [] })
  return applyThemeEdit({ code, map, theme }, request)
}

// The changed lines only, `-` before and `+` after
function changes(before: string, after: string) {
  const a = before.split('\n')
  const b = after.split('\n')
  let head = 0
  while (head < a.length && head < b.length && a[head] === b[head]) {
    head++
  }
  let tail = 0
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) {
    tail++
  }
  return [
    ...a.slice(head, a.length - tail).map(line => `- ${line}`),
    ...b.slice(head, b.length - tail).map(line => `+ ${line}`)
  ].join('\n')
}

function run(name: string, request: ThemeEditRequest) {
  const code = fixture(name)
  const result = edit(name, code, request)
  return { ...result, diff: changes(code, result.content) }
}

function refusal(action: () => unknown) {
  try {
    action()
  } catch (error) {
    expect(error).toBeInstanceOf(ThemeEditError)
    return { status: (error as ThemeEditError).status, message: (error as ThemeEditError).message }
  }
  throw new Error('Expected a refusal')
}

describe('scope: all (slot)', () => {
  it('replaces the class in the slot', () => {
    expect(run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} }).diff).toBe([
      `-     base: ['rounded-md font-medium', pillPadding, 'bg-default'],`,
      `+     base: ['rounded-full font-medium', pillPadding, 'bg-default'],`
    ].join('\n'))
  })

  it('replaces a whole string slot', () => {
    expect(run('pill', { part: 'label', from: 'truncate', to: 'line-clamp-1', scope: {} }).diff).toBe([
      `-     label: 'truncate',`,
      `+     label: 'line-clamp-1',`
    ].join('\n'))
  })

  it('replaces in the top-level base of a theme without slots', () => {
    expect(run('plain', { part: 'base', from: 'rounded-md', to: 'rounded-sm', scope: {} }).diff).toBe([
      `-   base: 'inline-flex rounded-md',`,
      `+   base: 'inline-flex rounded-sm',`
    ].join('\n'))
  })

  it('edits the variant that provides the class when no slot holds it', () => {
    expect(run('pill', { part: 'base', from: 'text-xs', to: 'text-sm', scope: {} }).diff).toBe([
      `-       sm: 'text-xs gap-1',`,
      `+       sm: 'text-sm gap-1',`
    ].join('\n'))
  })

  it('edits the widest rule that sets the class when no slot sets the property', () => {
    expect(run('card', { part: 'root', from: 'ring-default', to: 'ring-accented', scope: {} }).diff).toBe([
      `-         root: 'ring ring-default'`,
      `+         root: 'ring ring-accented'`
    ].join('\n'))
  })

  it('edits the rule named by `source` when the class sits in several', () => {
    expect(run('card', { part: 'root', from: 'ring-default', to: 'ring-accented', scope: {}, source: 'compound:0' }).diff).toBe([
      `-         root: 'rounded-md ring-default'`,
      `+         root: 'rounded-md ring-accented'`
    ].join('\n'))
  })

  it('refuses a `source` that does not set the class with 409', () => {
    expect(refusal(() => run('card', { part: 'root', from: 'ring-default', to: 'ring-accented', scope: {}, source: 'slot' })).status).toBe(409)
  })
})

describe('scope: one key (variant)', () => {
  it('appends to a string variant when the part is base', () => {
    expect(run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-xl', scope: { size: 'sm' } }).diff).toBe([
      `-       sm: 'text-xs gap-1',`,
      `+       sm: 'text-xs gap-1 rounded-xl',`
    ].join('\n'))
  })

  it('turns a string variant into an object only for another part', () => {
    expect(run('pill', { part: 'icon', from: 'size-4', to: 'size-3', scope: { size: 'sm' } }).diff).toBe([
      `-       sm: 'text-xs gap-1',`,
      `+       sm: {`,
      `+         base: 'text-xs gap-1',`,
      `+         icon: 'size-3'`,
      `+       },`
    ].join('\n'))
  })

  it('replaces the class the variant already sets for the property', () => {
    expect(run('pill', { part: 'icon', from: 'size-4', to: 'size-6', scope: { size: 'md' } }).diff).toBe([
      `-         icon: 'size-5'`,
      `+         icon: 'size-6'`
    ].join('\n'))
  })

  it('adds the part to a variant object that lacks it', () => {
    expect(run('pill', { part: 'label', from: 'truncate', to: 'font-bold', scope: { size: 'md' } }).diff).toBe([
      `-         icon: 'size-5'`,
      `+         icon: 'size-5',`,
      `+         label: 'font-bold'`
    ].join('\n'))
  })

  it('fills an empty variant value', () => {
    expect(run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-sm', scope: { color: 'neutral' } }).diff).toBe([
      `-       neutral: ''`,
      `+       neutral: 'rounded-sm'`
    ].join('\n'))
  })

  it('turns an empty variant value into an object without an empty base', () => {
    expect(run('pill', { part: 'icon', from: 'size-4', to: 'size-3', scope: { color: 'neutral' } }).diff).toBe([
      `-       neutral: ''`,
      `+       neutral: {`,
      `+         icon: 'size-3'`,
      `+       }`
    ].join('\n'))
  })

  it('adds to an empty variant object', () => {
    expect(run('card', { part: 'body', from: 'p-4', to: 'p-6', scope: { size: 'md' } }).diff).toBe([
      `-       md: {}`,
      `+       md: {`,
      `+         body: 'p-6'`,
      `+       }`
    ].join('\n'))
  })

  it('splices the static part of a template literal', () => {
    expect(run('pill', { part: 'base', from: 'gap-2', to: 'gap-3', scope: { size: 'lg' } }).diff).toBe([
      '-       lg: `${pillPadding} text-base gap-2`',
      '+       lg: `${pillPadding} text-base gap-3`'
    ].join('\n'))
  })

  it('appends to a template literal', () => {
    expect(run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-xl', scope: { size: 'lg' } }).diff).toBe([
      '-       lg: `${pillPadding} text-base gap-2`',
      '+       lg: `${pillPadding} text-base gap-2 rounded-xl`'
    ].join('\n'))
  })

  it('takes a boolean variant value', () => {
    expect(run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-none', scope: { block: true } }).diff).toBe([
      `-       true: 'w-full'`,
      `+       true: 'w-full rounded-none'`
    ].join('\n'))
  })
})

describe('scope: several keys (compound)', () => {
  it('reuses the compound with exactly those keys', () => {
    expect(run('pill', { part: 'base', from: 'rounded-lg', to: 'rounded-full', scope: { variant: 'solid', color: 'primary' } }).diff).toBe([
      `-     class: 'bg-primary text-inverted rounded-lg'`,
      `+     class: 'bg-primary text-inverted rounded-full'`
    ].join('\n'))
  })

  it('adds the part to a compound class object', () => {
    expect(run('pill', { part: 'label', from: 'truncate', to: 'italic', scope: { color: 'neutral', variant: 'outline' } }).diff).toBe([
      `-       icon: 'text-muted'`,
      `+       icon: 'text-muted',`,
      `+       label: 'italic'`
    ].join('\n'))
  })

  it('turns a compound class string into an object for another part', () => {
    expect(run('pill', { part: 'icon', from: 'size-4', to: 'size-3', scope: { color: 'primary', variant: 'solid' } }).diff).toBe([
      `-     class: 'bg-primary text-inverted rounded-lg'`,
      `+     class: {`,
      `+       base: 'bg-primary text-inverted rounded-lg',`,
      `+       icon: 'size-3'`,
      `+     }`
    ].join('\n'))
  })

  it('appends a compound in the file\'s inline shape', () => {
    expect(run('pill', { part: 'base', from: 'bg-default', to: 'bg-inverted', scope: { color: 'neutral', variant: 'solid' } }).diff).toBe([
      `+   }, {`,
      `+     color: 'neutral',`,
      `+     variant: 'solid',`,
      `+     class: 'bg-inverted'`
    ].join('\n'))
  })

  it('appends a compound with a class object for another part', () => {
    expect(run('pill', { part: 'icon', from: 'size-4', to: 'size-3', scope: { size: 'lg', block: true } }).diff).toBe([
      `+   }, {`,
      `+     size: 'lg',`,
      `+     block: true,`,
      `+     class: {`,
      `+       icon: 'size-3'`,
      `+     }`
    ].join('\n'))
  })

  it('does not reuse a compound with extra keys', () => {
    const { diff } = run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-sm', scope: { size: 'sm', block: true, color: 'primary' } })
    expect(diff).toContain(`+     color: 'primary',`)
    expect(diff).not.toContain(`'rounded-none'`)
  })

  it('appends a compound in the file\'s one-per-line shape', () => {
    const { content } = run('card', { part: 'root', from: 'rounded-lg', to: 'rounded-xl', scope: { variant: 'outline', size: 'sm' } })
    expect(content).toContain([
      `        root: 'rounded-md ring-default'`,
      `      }`,
      `    },`,
      `    {`,
      `      variant: 'outline',`,
      `      size: 'sm',`,
      `      class: {`,
      `        root: 'rounded-xl'`,
      `      }`,
      `    }`,
      `  ],`
    ].join('\n'))
  })

  it('adds compoundVariants to a theme without any', () => {
    expect(run('plain', { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: { size: 'sm', tone: 'loud' } }).diff).toBe([
      `-   }`,
      `+   },`,
      `+   compoundVariants: [{`,
      `+     size: 'sm',`,
      `+     tone: 'loud',`,
      `+     class: 'rounded-full'`,
      `+   }]`
    ].join('\n'))
  })

  it('reuses the compound it appended on the next edit of the unsaved buffer', () => {
    const first = edit('pill', fixture('pill'), { part: 'base', from: 'bg-default', to: 'bg-inverted', scope: { color: 'neutral', variant: 'solid' } })
    const second = edit('pill', first.content, { part: 'base', from: 'bg-inverted', to: 'bg-muted', scope: { color: 'neutral', variant: 'solid' } })
    expect(changes(first.content, second.content)).toBe([
      `-     class: 'bg-inverted'`,
      `+     class: 'bg-muted'`
    ].join('\n'))
  })
})

describe('a class written more than once in the rule', () => {
  // The classes a pill part renders with, as tailwind-variants merges them
  function rendered(code: string, part: string, props: Record<string, string | boolean> = {}) {
    const theme = (jiti.evalModule(code, { filename: `${fixtureDir}pill.ts`, async: false }) as { default: Record<string, any> }).default
    return (tv(theme) as unknown as (props: Record<string, string | boolean>) => Record<string, () => string>)(props)[part]!().split(' ')
  }

  it('replaces the last occurrence and drops the others, so the new class wins', () => {
    const code = fixture('pill').replace(`'rounded-md font-medium'`, `'rounded-md font-medium rounded-md'`)
    const result = edit('pill', code, { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} })
    expect(changes(code, result.content)).toBe([
      `-     base: ['rounded-md font-medium rounded-md', pillPadding, 'bg-default'],`,
      `+     base: ['font-medium rounded-full', pillPadding, 'bg-default'],`
    ].join('\n'))
    const classes = rendered(result.content, 'base', { variant: 'outline' })
    expect(classes).toContain('rounded-full')
    expect(classes).not.toContain('rounded-md')
  })

  it('handles three occurrences in a variant value', () => {
    const code = fixture('pill').replace(`sm: 'text-xs gap-1'`, `sm: 'text-xs gap-1 text-xs text-xs'`)
    const result = edit('pill', code, { part: 'base', from: 'text-xs', to: 'text-sm', scope: { size: 'sm' } })
    expect(changes(code, result.content)).toBe([
      `-       sm: 'text-xs gap-1 text-xs text-xs',`,
      `+       sm: 'gap-1 text-sm',`
    ].join('\n'))
    expect(rendered(result.content, 'base', { size: 'sm' })).toContain('text-sm')
    expect(rendered(result.content, 'base', { size: 'sm' })).not.toContain('text-xs')
  })

  it('replaces every class of the same group in a reused compound', () => {
    const code = fixture('pill').replace(`'bg-primary text-inverted rounded-lg'`, `'rounded-sm bg-primary text-inverted rounded-lg'`)
    const result = edit('pill', code, { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: { color: 'primary', variant: 'solid' } })
    expect(result.target).toBe('compound:0')
    expect(result.content).toContain(`class: 'bg-primary text-inverted rounded-full'`)
    const classes = rendered(result.content, 'base', { color: 'primary', variant: 'solid' })
    expect(classes).toContain('rounded-full')
    expect(classes.filter(name => name.startsWith('rounded-'))).toEqual(['rounded-full'])
  })

  it('rewrites every occurrence in a narrower rule with replaceToo', () => {
    const code = fixture('pill').replace(`'bg-primary text-inverted rounded-lg'`, `'rounded-lg bg-primary text-inverted rounded-lg'`)
    const result = edit('pill', code, { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: { variant: 'solid' }, replaceToo: true })
    expect(result.rewritten).toContain('compound:0')
    expect(result.content).toContain(`class: 'bg-primary text-inverted rounded-full'`)
    const classes = rendered(result.content, 'base', { color: 'primary', variant: 'solid' })
    expect(classes.filter(name => name.startsWith('rounded-'))).toEqual(['rounded-full'])
  })

  it('refuses when one of the occurrences is locked', () => {
    const code = fixture('pill').replace(`'rounded-md font-medium'`, `'rounded-md font-medium px-2'`)
    expect(refusal(() => edit('pill', code, { part: 'base', from: 'px-2', to: 'px-4', scope: {} }))).toEqual({ status: 400, message: expect.stringContaining('pillPadding') })
  })

  it('drops a repeat in the static part of a template literal', () => {
    const code = fixture('pill').replace(`lg: \`\${pillPadding} text-base gap-2\``, `lg: \`\${pillPadding} text-base gap-2 text-base\``)
    expect(code).toContain('gap-2 text-base`')
    expect(edit('pill', code, { part: 'base', from: 'text-base', to: 'text-lg', scope: { size: 'lg' } }).content).toContain('`${pillPadding} gap-2 text-lg`')
  })
})

describe('replaceToo', () => {
  it('leaves narrower rules alone by default', () => {
    const result = run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} })
    expect(result.rewritten).toEqual([])
  })

  it('also rewrites the narrower rules that set the same property', () => {
    const result = run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {}, replaceToo: true })
    expect(result.content).toContain(`base: ['rounded-full font-medium', pillPadding, 'bg-default'],`)
    expect(result.content).toContain(`class: 'bg-primary text-inverted rounded-full'`)
    expect(result.content).toContain(`class: 'rounded-full'`)
    expect(result.content).not.toContain('rounded-lg')
    expect(result.content).not.toContain('rounded-none')
    expect(result.rewritten).toEqual(['compound:0', 'compound:2'])
  })

  it('skips the rules that reach instances outside the scope', () => {
    const result = run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: { variant: 'solid' }, replaceToo: true })
    expect(result.rewritten).toEqual(['compound:0'])
    expect(result.skipped).toEqual(['compound:2'])
    expect(result.content).toContain(`class: 'rounded-none'`)
  })
})

describe('refusals', () => {
  it('refuses a locked class with 400', () => {
    expect(refusal(() => run('pill', { part: 'base', from: 'px-2', to: 'px-4', scope: {} }))).toEqual({ status: 400, message: expect.stringContaining('locked') })
  })

  it('refuses when the class the variant sets for the property is locked', () => {
    expect(refusal(() => run('pill', { part: 'base', from: 'px-2', to: 'px-4', scope: { size: 'lg' } })).status).toBe(400)
  })

  it('refuses an unknown variant key or value with 400', () => {
    expect(refusal(() => run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-sm', scope: { shape: 'round' } })).status).toBe(400)
    expect(refusal(() => run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-sm', scope: { size: 'huge' } })).status).toBe(400)
    expect(refusal(() => run('pill', { part: 'base', from: 'rounded-md', to: 'rounded-sm', scope: { size: '__proto__' } })).status).toBe(400)
  })

  it('refuses an unknown part with 400', () => {
    expect(refusal(() => run('pill', { part: 'trailing', from: 'rounded-md', to: 'rounded-sm', scope: {} })).status).toBe(400)
  })

  it('refuses a class that is not in the part with 409', () => {
    expect(refusal(() => run('pill', { part: 'base', from: 'rounded-3xl', to: 'rounded-sm', scope: {} })).status).toBe(409)
  })

  it('refuses a value that is not a single class with 400', () => {
    for (const to of ['', 'a b', `content-['x']`, 'a`b', '${x}']) {
      expect(refusal(() => run('pill', { part: 'base', from: 'rounded-md', to, scope: {} })).status).toBe(400)
    }
  })
})

describe('text shape', () => {
  it('keeps CRLF line endings, also in the lines it adds', () => {
    const code = fixture('pill').replace(/\n/g, '\r\n')
    const { content } = edit('pill', code, { part: 'icon', from: 'size-4', to: 'size-3', scope: { size: 'sm' } })
    expect(content.split('\r\n').length).toBe(content.split('\n').length)
    expect(content).toContain(`      sm: {\r\n        base: 'text-xs gap-1',\r\n        icon: 'size-3'\r\n      },\r\n`)
  })
})

describe('real Button theme', () => {
  const code = readFileSync(buttonFile, 'utf8')
  const options = { theme: { colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'], transitions: true } }
  const eslint = new ESLint({ cwd: rootDir })

  function evaluateButton(text: string) {
    const template = (jiti.evalModule(text, { filename: buttonFile, async: false }) as { default: (options: unknown) => Record<string, any> }).default
    return template(options)
  }

  function editButton(request: ThemeEditRequest, text = code) {
    const theme = evaluateButton(text)
    const map = buildThemeSourceMap({ id: 'button', code: text, evaluated: theme, modules: { './utils/control-geometry': controlGeometry, './field-group': fieldGroup }, themeFiles: [] })
    const result = applyThemeEdit({ code: text, map, theme }, request)
    return { ...result, diff: changes(text, result.content) }
  }

  // The base classes a Button renders with, as tailwind-variants merges them
  function renderedBase(text: string, props: Record<string, string>) {
    return (tv(evaluateButton(text)) as unknown as (props: Record<string, string>) => { base: () => string })(props).base().split(' ')
  }

  async function lint(content: string) {
    const [report] = await eslint.lintText(content, { filePath: buttonFile })
    return report!.messages.map(message => `${message.line}:${message.column} ${message.ruleId} ${message.message}`)
  }

  it('appends a solid primary compound after the last one and passes lint', async () => {
    const result = editButton({ part: 'base', from: 'rounded-[var(--ui-button-frame-radius,var(--ui-button-radius))]', to: 'rounded-full', scope: { variant: 'solid', color: 'primary' } })
    expect(result.target).toBe('compound:new')
    expect(result.diff).toBe([
      `+   }, {`,
      `+     variant: 'solid',`,
      `+     color: 'primary',`,
      `+     class: 'rounded-full'`
    ].join('\n'))
    expect(await lint(result.content)).toEqual([])
  }, 60_000)

  it('splices a size template and turns an empty variant into an object, and passes lint', async () => {
    const size = editButton({ part: 'base', from: 'text-xs', to: 'text-sm', scope: { size: 'xs' } })
    expect(size.diff).toBe([
      '-         base: `${controlPy.xs} ${controlIconSize.xs} text-xs gap-1`,',
      '+         base: `${controlPy.xs} ${controlIconSize.xs} text-sm gap-1`,'
    ].join('\n'))
    const link = editButton({ part: 'label', from: 'truncate', to: 'underline', scope: { variant: 'link' } })
    expect(link.diff).toBe([
      `-       link: ''`,
      `+       link: {`,
      `+         label: 'underline'`,
      `+       }`
    ].join('\n'))
    expect(await lint(size.content)).toEqual([])
    expect(await lint(link.content)).toEqual([])
  }, 60_000)

  it('rewrites the shared literal of a mapped compound once with replaceToo, inside the scope only', async () => {
    const result = editButton({ part: 'base', from: 'text-inverted', to: 'text-default', scope: { variant: 'solid' }, replaceToo: true })
    expect(result.rewritten).toEqual(['compound:0', 'compound:1', 'compound:2', 'compound:3', 'compound:4', 'compound:5', 'compound:36'])
    const before = code.split('\n')
    const after = result.content.split('\n')
    expect(after.length).toBe(before.length)
    expect(after.flatMap((line, index) => line === before[index] ? [] : [`${index + 1}: ${line.trim()}`])).toEqual([
      `29: solid: 'text-default',`,
      '88: class: `text-default bg-${color} hover:bg-${color}/75 active:bg-${color}/75 disabled:bg-${color} aria-disabled:bg-${color} outline-${color}/25 focus-visible:outline-3`',
      `112: class: 'text-default bg-inverted hover:bg-inverted/90 active:bg-inverted/90 disabled:bg-inverted aria-disabled:bg-inverted outline-inverted/25 focus-visible:outline-3'`
    ])
    expect(await lint(result.content)).toEqual([])
  }, 60_000)

  it('refuses the locked padding', () => {
    expect(refusal(() => editButton({ part: 'base', from: 'py-(--py)', to: 'py-2', scope: {} }))).toEqual({ status: 400, message: expect.stringContaining('controlPadding') })
  })

  describe('a class a `.map()` compound builds from its item', () => {
    const solidPrimary = { variant: 'solid', color: 'primary' }

    it('is overridden by a new literal compound for the scope, the `.map()` untouched', async () => {
      const result = editButton({ part: 'base', from: 'bg-primary', to: 'bg-success', scope: solidPrimary, source: 'compound:0' })
      expect(result.target).toBe('compound:new')
      expect(result.diff).toBe([
        `+   }, {`,
        `+     variant: 'solid',`,
        `+     color: 'primary',`,
        `+     class: 'bg-success'`
      ].join('\n'))
      expect(renderedBase(result.content, solidPrimary)).toContain('bg-success')
      expect(renderedBase(result.content, solidPrimary)).not.toContain('bg-primary')
      expect(renderedBase(result.content, { variant: 'solid', color: 'secondary' })).toContain('bg-secondary')
      expect(await lint(result.content)).toEqual([])
    }, 60_000)

    it('gets a compound even for a one-key scope, never the variant', () => {
      const result = editButton({ part: 'base', from: 'text-primary', to: 'text-success', scope: { color: 'primary' }, source: 'compound:12' })
      expect(result.target).toBe('compound:new')
      expect(result.diff).toBe([
        `+   }, {`,
        `+     color: 'primary',`,
        `+     class: 'text-success'`
      ].join('\n'))
      expect(renderedBase(result.content, { variant: 'soft', color: 'primary' })).toContain('text-success')
      expect(renderedBase(result.content, { variant: 'soft', color: 'primary' })).not.toContain('text-primary')
    })

    it('reuses the compound it appended on the next edit of the unsaved buffer', () => {
      const first = editButton({ part: 'base', from: 'bg-primary', to: 'bg-success', scope: solidPrimary, source: 'compound:0' })
      const second = editButton({ part: 'base', from: 'bg-success', to: 'bg-info', scope: solidPrimary }, first.content)
      expect(changes(code, second.content)).toBe([
        `+   }, {`,
        `+     variant: 'solid',`,
        `+     color: 'primary',`,
        `+     class: 'bg-info'`
      ].join('\n'))
      expect(renderedBase(second.content, solidPrimary)).toContain('bg-info')
    })

    it('stays locked with no scope', () => {
      expect(refusal(() => editButton({ part: 'base', from: 'bg-primary', to: 'bg-success', scope: {}, source: 'compound:0' }))).toEqual({ status: 400, message: expect.stringContaining('locked') })
    })

    it('does not unlock a named helper', () => {
      expect(refusal(() => editButton({ part: 'base', from: 'py-(--py)', to: 'py-2', scope: solidPrimary }))).toEqual({ status: 400, message: expect.stringContaining('controlPadding') })
    })
  })
})
