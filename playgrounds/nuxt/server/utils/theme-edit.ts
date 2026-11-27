import { parseSync } from 'oxc-parser'
import { classOverrides, findOverridingRules, ruleOrder, scopeTarget, themeRules } from './theme-scope'
import type { ThemeScope } from './theme-scope'
import { propertyKey, themeRoot, unwrap } from './theme-source-map'
import type { Node, ThemeClass, ThemeLayer, ThemeSourceMap } from './theme-source-map'

export interface ThemeEditRequest {
  part: string
  /** The class of the row being edited */
  from: string
  /** One class, no whitespace, quotes, backslash or template placeholder */
  to: string
  scope: ThemeScope
  /** Also rewrite the narrower rules that would keep instances of the scope from changing */
  replaceToo?: boolean
  /** The row's source (`slot`, `variant:<key>=<value>`, `compound:<index>`), when the class sits in several rules */
  source?: string
}

export interface ThemeEditInput {
  /** The theme file text the edit applies to: the Theme buffer, possibly ahead of the file on disk */
  code: string
  /** `buildThemeSourceMap` of `code` */
  map: ThemeSourceMap
  /** `code` evaluated with the module options */
  theme: Record<string, any>
}

export interface ThemeEditResult {
  content: string
  /** The rule written to: `slot`, `variant:<key>=<value>`, `compound:<index>` or `compound:new` */
  target: string
  /** Narrower rules rewritten by `replaceToo` */
  rewritten: string[]
  /** Narrower rules left alone because they also reach instances outside the scope */
  skipped: string[]
}

export class ThemeEditError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

interface Splice {
  start: number
  end: number
  text: string
}

interface Format {
  code: string
  eol: string
  unit: string
  quote: string
}

const SAFE_CLASS = /^[^\s'"`\\]+$/
const IDENTIFIER = /^[A-Z_$][\w$]*$/i

function fail(status: number, message: string): never {
  throw new ThemeEditError(status, message)
}

function formatOf(code: string): Format {
  const first = code.split('\n').map(line => /^([ \t]+)[^\s*]/.exec(line)?.[1]).find(Boolean)
  const unit = first?.startsWith('\t') ? '\t' : first ?? '  '
  const singles = code.match(/'/g)?.length ?? 0
  const doubles = code.match(/"/g)?.length ?? 0
  return { code, eol: code.includes('\r\n') ? '\r\n' : '\n', unit, quote: doubles > singles ? '"' : '\'' }
}

function lineIndent(code: string, offset: number) {
  const start = code.lastIndexOf('\n', offset - 1) + 1
  return /^[ \t]*/.exec(code.slice(start))![0]
}

function sameLine(code: string, from: number, to: number) {
  return !code.slice(from, to).includes('\n')
}

function keyText(key: string) {
  return IDENTIFIER.test(key) ? key : `'${key}'`
}

function stringText(format: Format, value: string) {
  return `${format.quote}${value}${format.quote}`
}

function conditionText(format: Format, value: string | boolean) {
  return value === true || value === false || value === 'true' || value === 'false' ? String(value) : stringText(format, value)
}

function objectText(format: Format, entries: Array<[string, string]>, indent: string) {
  const inner = indent + format.unit
  return `{${format.eol}${entries.map(([key, value]) => `${inner}${keyText(key)}: ${value}`).join(`,${format.eol}`)}${format.eol}${indent}}`
}

function findProperty(object: Node, key: string): Node | undefined {
  return (object.properties as Node[]).findLast(property => propertyKey(property) === key)
}

function isString(node: Node) {
  return (node.type === 'Literal' && typeof node.value === 'string') || node.type === 'TemplateLiteral'
}

function isEmptyString(node: Node) {
  return node.type === 'Literal' && node.value === ''
}

function isClassValue(node: Node) {
  return isString(node) || node.type === 'ArrayExpression'
}

function appendToString(format: Format, node: Node, to: string): Splice {
  const at = node.end - 1
  const separator = /\S/.test(format.code.slice(node.start + 1, at)) ? ' ' : ''
  return { start: at, end: at, text: `${separator}${to}` }
}

// A class value of the part: a string or template gets the class, an array gets it in its last plain string
function appendToValue(format: Format, node: Node, to: string): Splice {
  if (isString(node)) {
    return appendToString(format, node, to)
  }
  if (node.type === 'ArrayExpression') {
    const elements = (node.elements as Array<Node | null>).filter((element): element is Node => !!element)
    const last = elements.findLast(element => element.type === 'Literal' && typeof element.value === 'string')
    if (last) {
      return appendToString(format, last, to)
    }
    const tail = elements.at(-1)
    return tail
      ? { start: tail.end, end: tail.end, text: `, ${stringText(format, to)}` }
      : { start: node.start + 1, end: node.start + 1, text: stringText(format, to) }
  }
  fail(400, 'The part\'s value is locked: it is not a literal string')
}

function insertProperty(format: Format, object: Node, key: string, value: (indent: string) => string): Splice {
  const { code } = format
  const properties = object.properties as Node[]
  const last = properties.at(-1)
  if (!last) {
    const indent = lineIndent(code, object.start)
    const inner = indent + format.unit
    return { start: object.start, end: object.end, text: `{${format.eol}${inner}${keyText(key)}: ${value(inner)}${format.eol}${indent}}` }
  }
  if (sameLine(code, object.start, last.end)) {
    return { start: last.end, end: last.end, text: `, ${keyText(key)}: ${value(lineIndent(code, last.start))}` }
  }
  const indent = lineIndent(code, last.start)
  return { start: last.end, end: last.end, text: `,${format.eol}${indent}${keyText(key)}: ${value(indent)}` }
}

/**
 * Puts `to` on `part` of a rule's class value (a variant value or a compound's `class`): a string stays a string for
 * `base` and becomes `{ base, [part] }` for another part, an object gets the part.
 */
function writeRuleValue(format: Format, property: Node, part: string, to: string): Splice {
  const value = unwrap(property.value)
  if (part === 'base' && isClassValue(value)) {
    return appendToValue(format, value, to)
  }
  if (isString(value)) {
    const indent = lineIndent(format.code, property.start)
    const entries: Array<[string, string]> = isEmptyString(value) ? [] : [['base', format.code.slice(value.start, value.end)]]
    return { start: value.start, end: value.end, text: objectText(format, [...entries, [part, stringText(format, to)]], indent) }
  }
  if (value.type === 'ObjectExpression') {
    const existing = findProperty(value, part)
    if (existing) {
      return appendToValue(format, unwrap(existing.value), to)
    }
    return insertProperty(format, value, part, () => stringText(format, to))
  }
  fail(400, 'The rule\'s value is locked: it is not a literal')
}

function ruleValueText(format: Format, part: string, to: string, indent: string) {
  return part === 'base' ? stringText(format, to) : objectText(format, [[part, stringText(format, to)]], indent)
}

function layerOf(map: ThemeSourceMap, source: string, part: string) {
  return map.layers.find(layer => layer.source === source && layer.part === part)
}

function literalCondition(node: Node, value: string | boolean) {
  const inner = unwrap(node)
  return inner.type === 'Literal' && String(inner.value) === String(value)
}

// A compound written as an object literal with exactly the scope's conditions, at or after `after` in the file
function findCompoundNode(array: Node | undefined, scope: ThemeScope, after = 0) {
  if (!array || array.type !== 'ArrayExpression') {
    return undefined
  }
  return (array.elements as Array<Node | null>).find((element): element is Node => {
    if (!element || element.type !== 'ObjectExpression' || element.start < after) {
      return false
    }
    const conditions = (element.properties as Node[]).filter(property => !['class', 'className'].includes(propertyKey(property) ?? ''))
    return conditions.length === Object.keys(scope).length && conditions.every((property) => {
      const key = propertyKey(property)
      return key !== undefined && key in scope && literalCondition(property.value, scope[key]!)
    })
  })
}

function compoundIndexOf(map: ThemeSourceMap, node: Node) {
  const layer = map.layers.find(entry => entry.source.startsWith('compound:') && entry.at.start >= node.start && entry.at.end <= node.end)
  return layer ? layer.source : undefined
}

function appendCompound(format: Format, root: Node, part: string, to: string, scope: ThemeScope): Splice {
  const { code } = format
  const conditions = Object.entries(scope).map(([key, value]) => [key, conditionText(format, value)] as [string, string])
  const property = findProperty(root, 'compoundVariants')
  if (!property) {
    const last = (root.properties as Node[]).at(-1)!
    const indent = lineIndent(code, last.start)
    const inner = indent + format.unit
    const item = objectText(format, [...conditions, ['class', ruleValueText(format, part, to, inner)]], indent)
    return { start: last.end, end: last.end, text: `,${format.eol}${indent}compoundVariants: [${item}]` }
  }
  const array = unwrap(property.value)
  if (array.type !== 'ArrayExpression') {
    fail(422, 'compoundVariants is not an array literal')
  }
  const elements = (array.elements as Array<Node | null>).filter((element): element is Node => !!element)
  const last = elements.at(-1)
  if (!last) {
    const indent = lineIndent(code, property.start)
    const item = objectText(format, [...conditions, ['class', ruleValueText(format, part, to, indent + format.unit)]], indent)
    return { start: array.start + 1, end: array.end - 1, text: item }
  }
  // Same separator and indentation as the entries already there: `}, {` or one entry per line
  const previous = elements.at(-2)
  const separator = previous
    ? code.slice(previous.end, last.start).replace(/^\s*,/, '')
    : sameLine(code, array.start, last.start) ? ' ' : `${format.eol}${lineIndent(code, last.start)}`
  const indent = lineIndent(code, last.end - 1)
  const item = objectText(format, [...conditions, ['class', ruleValueText(format, part, to, indent + format.unit)]], indent)
  return { start: last.end, end: last.end, text: `,${separator}${item}` }
}

function validate(theme: Record<string, any>, request: ThemeEditRequest) {
  if (typeof request.to !== 'string' || !SAFE_CLASS.test(request.to) || request.to.includes('${')) {
    fail(400, 'The new value must be one class without whitespace, quotes or backslashes')
  }
  if (typeof request.from !== 'string' || !request.from || typeof request.part !== 'string') {
    fail(400, 'Part and class are required')
  }
  if (!request.scope || typeof request.scope !== 'object' || Array.isArray(request.scope)) {
    fail(400, 'Invalid scope')
  }
  const parts = theme.slots && typeof theme.slots === 'object' ? Object.keys(theme.slots) : ['base']
  if (!parts.includes(request.part)) {
    fail(400, `Unknown part: ${request.part}`)
  }
  for (const [key, value] of Object.entries(request.scope)) {
    const values = theme.variants && Object.hasOwn(theme.variants, key) ? theme.variants[key] : undefined
    if (!values || typeof values !== 'object' || !Object.hasOwn(values, String(value))) {
      fail(400, `Unknown variant value: ${key}=${String(value)}`)
    }
  }
}

function classEntry(layer: ThemeLayer | undefined, name: string) {
  return layer?.classes.find(entry => entry.class === name)
}

// A rule can write the same class more than once (`'rounded-md … rounded-md'`)
function classEntries(layer: ThemeLayer | undefined, name: string) {
  return layer?.classes.filter(entry => entry.class === name) ?? []
}

// Drops a class and one space next to it, the following one first so neighbouring removals never overlap
function removal(code: string, entry: ThemeClass): Splice {
  if (/[ \t]/.test(code[entry.end] ?? '')) {
    return { start: entry.start, end: entry.end + 1, text: '' }
  }
  if (/[ \t]/.test(code[entry.start - 1] ?? '')) {
    return { start: entry.start - 1, end: entry.end, text: '' }
  }
  return { start: entry.start, end: entry.end, text: '' }
}

// The new class takes the place of the last entry, the one that wins in tailwind-merge; the others are dropped
function replaceEntries(code: string, entries: ThemeClass[], to: string): Splice[] {
  entries.forEach(assertLiteral)
  const last = entries.at(-1)!
  return entries.map(entry => entry === last ? { start: entry.start, end: entry.end, text: to } : removal(code, entry))
}

function assertLiteral(entry: ThemeClass) {
  if (entry.kind === 'locked') {
    fail(400, `The class ${entry.class} is locked: it comes from ${entry.helper ?? entry.expression}`)
  }
}

/**
 * A class a `.map()` compound builds from its item (`bg-${color}` → `bg-primary`), with no named helper: locked in
 * place, but a scoped edit can override it with a literal compound for the scope placed after it.
 */
function isMappedPlaceholder(layer: ThemeLayer, entry: ThemeClass) {
  return layer.repeat === true && entry.kind === 'locked' && entry.helper === null
}

// The rule the row's class comes from: the named source, else the slot, else the widest rule that sets it
function providerOf(input: ThemeEditInput, request: ThemeEditRequest) {
  const layers = input.map.layers.filter(layer => layer.part === request.part && classEntry(layer, request.from))
  const provider = request.source
    ? layers.find(layer => layer.source === request.source)
    : layers.find(layer => layer.source === 'slot') ?? layers.toSorted((a, b) => ruleOrder(input.theme, a.source) - ruleOrder(input.theme, b.source))[0]
  if (!provider) {
    fail(409, `The class ${request.from} is not in ${request.part}${request.source ? ` (${request.source})` : ''}`)
  }
  const entry = classEntry(provider, request.from)!
  if (!(Object.keys(request.scope).length && isMappedPlaceholder(provider, entry))) {
    classEntries(provider, request.from).forEach(assertLiteral)
  }
  return provider
}

function targetOf(input: ThemeEditInput, request: ThemeEditRequest, provider: ThemeLayer) {
  if (Object.keys(request.scope).length) {
    return scopeTarget(input.theme, request.scope)
  }
  const slot = themeRules(input.theme).find(rule => rule.source === 'slot' && rule.part === request.part)
  const slotHolds = provider.source === 'slot' || slot?.classes.some(name => classOverrides(request.to, name))
  return slotHolds ? 'slot' : provider.source
}

// The classes of the target rule the new class takes the place of: the row's class, else those in the same group
function replacedEntries(layer: ThemeLayer | undefined, request: ThemeEditRequest) {
  const own = classEntries(layer, request.from)
  return own.length ? own : layer?.classes.filter(entry => classOverrides(request.to, entry.class)) ?? []
}

function writeTarget(input: ThemeEditInput, format: Format, root: Node, request: ThemeEditRequest, target: string, after = 0): { splices: Splice[], target: string } {
  const { map, theme } = input
  const { part, to, scope } = request

  if (target.startsWith('compound:')) {
    let node: Node | undefined
    let source = target
    // A scoped edit reuses a compound written with exactly the scope's conditions, else appends one; with no scope the target is the rule that provides the class
    if (Object.keys(scope).length) {
      const property = findProperty(root, 'compoundVariants')
      node = findCompoundNode(property && unwrap(property.value), scope, after)
      if (!node) {
        return { splices: [appendCompound(format, root, part, to, scope)], target: 'compound:new' }
      }
      source = compoundIndexOf(map, node) ?? target
    }
    const entries = replacedEntries(layerOf(map, source, part), request)
    if (entries.length) {
      return { splices: replaceEntries(format.code, entries, to), target: source }
    }
    const classProperty = node && (findProperty(node, 'class') ?? findProperty(node, 'className'))
    if (!classProperty) {
      fail(422, 'The compound has no class to edit')
    }
    return { splices: [writeRuleValue(format, classProperty, part, to)], target: source }
  }

  const entries = replacedEntries(layerOf(map, target, part), request)
  if (entries.length) {
    return { splices: replaceEntries(format.code, entries, to), target }
  }

  if (target === 'slot') {
    const slots = findProperty(root, 'slots')
    const holder = slots ? unwrap(slots.value) : root
    const property = holder.type === 'ObjectExpression' ? findProperty(holder, slots ? part : 'base') : undefined
    if (!property) {
      fail(400, `The ${part} slot is locked: it is not written in this file`)
    }
    return { splices: [appendToValue(format, unwrap(property.value), to)], target }
  }

  const [key, value] = target.slice('variant:'.length).split('=') as [string, string]
  const variants = findProperty(root, 'variants')
  const values = variants && unwrap(variants.value).type === 'ObjectExpression' ? findProperty(unwrap(variants.value), key) : undefined
  const object = values && unwrap(values.value)
  if (!object || object.type !== 'ObjectExpression') {
    fail(400, `The ${key} variant is locked: it is not written in this file`)
  }
  const property = findProperty(object, value)
  if (property) {
    return { splices: [writeRuleValue(format, property, part, to)], target }
  }
  // A value spread from an expression (`...Object.fromEntries(…)`): a literal key may only shadow an empty one
  const evaluated = theme.variants[key][value]
  const empty = themeRules({ variants: { [key]: { [value]: evaluated } } }).every(rule => !rule.classes.length)
  if (!empty) {
    fail(400, `The ${key}=${value} variant value is locked: it is not written in this file`)
  }
  return { splices: [insertProperty(format, object, value, indent => ruleValueText(format, part, to, indent))], target }
}

// Literal tokens of a `.map()` compound are shared by every item: rewrite one only when all its items are in the set
function sharedBy(map: ThemeSourceMap, part: string, start: number) {
  return map.layers.filter(layer => layer.part === part && layer.classes.some(entry => entry.kind === 'literal' && entry.start === start)).map(layer => layer.source)
}

function applySplices(code: string, splices: Splice[]) {
  const sorted = splices.toSorted((a, b) => b.start - a.start)
  sorted.forEach((splice, index) => {
    const next = sorted[index + 1]
    if (next && next.end > splice.start) {
      fail(422, 'Overlapping edits')
    }
  })
  return sorted.reduce((text, splice) => text.slice(0, splice.start) + splice.text + text.slice(splice.end), code)
}

/**
 * Returns the theme file text with `from` replaced by `to` on `part` at `scope`, in the file's own shape: only the
 * edited strings change, added entries copy the indentation, separators and line endings around them.
 */
export function applyThemeEdit(input: ThemeEditInput, request: ThemeEditRequest): ThemeEditResult {
  const { code, map, theme } = input
  validate(theme, request)
  const format = formatOf(code)
  const program = parseSync('theme.ts', code).program as unknown as Node
  const { object: root } = themeRoot(program, new Map())
  if (!root) {
    fail(422, 'The theme has no object literal')
  }

  const provider = providerOf(input, request)
  // A mapped placeholder is overridden by a literal compound for the scope after the `.map()`, never edited in place
  const written = isMappedPlaceholder(provider, classEntry(provider, request.from)!)
    ? writeTarget(input, format, root, request, 'compound:new', provider.at.end)
    : writeTarget(input, format, root, request, targetOf(input, request, provider))
  const splices = [...written.splices]
  const rewritten: string[] = []
  const skipped: string[] = []

  if (request.replaceToo) {
    const rules = findOverridingRules(theme, { part: request.part, to: request.to, scope: request.scope, target: written.target })
    const inside = new Set(rules.filter(rule => rule.inside).map(rule => rule.source))
    const locked: string[] = []
    for (const rule of rules) {
      const entries = classEntries(layerOf(map, rule.source, rule.part), rule.class)
      const shared = entries.some(entry => entry.kind === 'literal' && !sharedBy(map, rule.part, entry.start).every(source => inside.has(source)))
      if (!rule.inside || !entries.length || shared) {
        skipped.push(rule.source)
        continue
      }
      if (entries.some(entry => entry.kind === 'locked')) {
        locked.push(`${rule.source} (${rule.class})`)
        continue
      }
      rewritten.push(rule.source)
      // A `.map()` literal is the same text for every item: rewrite it once
      if (!splices.some(splice => entries.some(entry => splice.start <= entry.start && splice.end >= entry.end))) {
        splices.push(...replaceEntries(code, entries, request.to))
      }
    }
    if (locked.length) {
      fail(400, `Locked classes in narrower rules: ${locked.join(', ')}`)
    }
  }

  return { content: applySplices(code, splices), target: written.target, rewritten, skipped }
}
