import { posix } from 'node:path'
import { parseSync } from 'oxc-parser'

export interface ThemeLocation {
  line: number
  column: number
  start: number
  end: number
}

export interface ThemeLiteralClass extends ThemeLocation {
  class: string
  kind: 'literal'
  template?: true
}

export interface ThemeLockedClass extends ThemeLocation {
  class: string
  kind: 'locked'
  helper: string | null
  expression: string
}

export type ThemeClass = ThemeLiteralClass | ThemeLockedClass

export interface ThemeLayer {
  layer: string
  source: string
  part: string
  repeat?: true
  at: ThemeLocation
  classes: ThemeClass[]
}

export interface ThemeHelper {
  from: string
  sharedWith: string[]
}

export interface ThemeSourceMap {
  path: string
  layers: ThemeLayer[]
  helpers: Record<string, ThemeHelper>
}

export interface ThemeSourceInput {
  /** Theme id relative to `src/theme`, without extension (`button`, `prose/h1`) */
  id: string
  code: string
  /** The theme as the app evaluates it (`#build/ui/<id>`) */
  evaluated: Record<string, any>
  /** Module namespaces of the theme's relative imports, keyed by the import request as written */
  modules: Record<string, Record<string, unknown>>
  /** Every theme file, to find which ones share a helper */
  themeFiles: Array<{ id: string, code: string }>
}

export type Node = { type: string, start: number, end: number, [key: string]: any }

type Origin = { node: Node } | { via: Node } | { none: Node }

interface Token {
  kind: 'literal' | 'locked'
  classes: string[] | null
  pattern?: RegExp
  start: number
  end: number
  template?: true
  helper?: string | null
  expression?: string
}

interface ImportBinding {
  request: string
  imported: string
}

interface Context {
  id: string
  code: string
  lineStarts: number[]
  imports: Map<string, ImportBinding>
  locals: Map<string, Node>
  modules: Record<string, Record<string, unknown>>
  helpers: Set<string>
  inherited: Node | null
  /** First parameters of the theme's function values: `defuFn` passes them the inherited value */
  inheritedParams: Set<string>
}

interface CompoundEntry {
  node: Node | null
  via: Node | null
  repeat: boolean
  param?: string
}

const FAIL = Symbol('unresolved')

const WRAPPERS = new Set(['ParenthesizedExpression', 'TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion'])

export function unwrap(node: Node): Node {
  return WRAPPERS.has(node.type) ? unwrap(node.expression) : node
}

function lineStartsOf(code: string) {
  const starts = [0]
  for (let i = 0; i < code.length; i++) {
    if (code[i] === '\n') {
      starts.push(i + 1)
    }
  }
  return starts
}

function locate(ctx: Context, start: number, end: number): ThemeLocation {
  let low = 0
  let high = ctx.lineStarts.length - 1
  while (low < high) {
    const mid = (low + high + 1) >> 1
    if (ctx.lineStarts[mid]! <= start) {
      low = mid
    } else {
      high = mid - 1
    }
  }
  return { line: low + 1, column: start - ctx.lineStarts[low]! + 1, start, end }
}

function splitClasses(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.split(/\s+/).filter(Boolean)
  }
  if (Array.isArray(value)) {
    return value.flatMap(splitClasses)
  }
  return []
}

function isClassValue(value: unknown) {
  return typeof value === 'string' || Array.isArray(value)
}

function sameValue(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function propertyKey(property: Node): string | undefined {
  if (property.type !== 'Property' || property.computed) {
    return undefined
  }
  const key = property.key as Node
  if (key.type === 'Identifier') {
    return key.name
  }
  if (key.type === 'Literal') {
    return String(key.value)
  }
  return undefined
}

function findProperty(object: Node, key: string): Node | undefined {
  let found: Node | undefined
  for (const property of object.properties as Node[]) {
    if (propertyKey(property) === key) {
      found = property.value
    }
  }
  return found ? unwrap(found) : undefined
}

function rootIdentifier(node: Node): string | null {
  const inner = unwrap(node)
  if (inner.type === 'Identifier') {
    return inner.name
  }
  if (inner.type === 'MemberExpression') {
    return rootIdentifier(inner.object)
  }
  if (inner.type === 'CallExpression') {
    return rootIdentifier(inner.callee)
  }
  return null
}

function helperOf(ctx: Context, node: Node): string | null {
  if (isFunction(unwrap(node)) && ctx.inherited) {
    return helperOf(ctx, ctx.inherited)
  }
  const root = rootIdentifier(node)
  if (root && (ctx.imports.has(root) || ctx.locals.has(root))) {
    ctx.helpers.add(root)
    return root
  }
  return null
}

function evaluate(ctx: Context, node: Node, params: Record<string, unknown>, seen = new Set<string>()): unknown {
  const inner = unwrap(node)
  switch (inner.type) {
    case 'Literal':
      return inner.value
    case 'TemplateLiteral': {
      let out = ''
      for (let i = 0; i < inner.quasis.length; i++) {
        out += inner.quasis[i].value.cooked ?? ''
        if (i < inner.expressions.length) {
          const value = evaluate(ctx, inner.expressions[i], params, seen)
          if (value === FAIL) {
            return FAIL
          }
          out += String(value)
        }
      }
      return out
    }
    case 'Identifier': {
      if (inner.name in params) {
        return params[inner.name]
      }
      const binding = ctx.imports.get(inner.name)
      if (binding) {
        const namespace = ctx.modules[binding.request]
        if (!namespace) {
          return FAIL
        }
        return binding.imported === '*' ? namespace : (binding.imported in namespace ? namespace[binding.imported] : FAIL)
      }
      const local = ctx.locals.get(inner.name)
      if (local && !seen.has(inner.name)) {
        return evaluate(ctx, local, params, new Set([...seen, inner.name]))
      }
      return FAIL
    }
    case 'MemberExpression': {
      const object = evaluate(ctx, inner.object, params, seen)
      if (object === FAIL || object === null || typeof object !== 'object') {
        return FAIL
      }
      const key = inner.computed ? evaluate(ctx, inner.property, params, seen) : inner.property.name
      if (key === FAIL) {
        return FAIL
      }
      return (object as Record<string, unknown>)[String(key)]
    }
    case 'CallExpression': {
      const callee = evaluate(ctx, inner.callee, params, seen)
      if (typeof callee !== 'function') {
        return FAIL
      }
      const args = (inner.arguments as Node[]).map(argument => evaluate(ctx, argument, params, seen))
      return args.includes(FAIL) ? FAIL : callee(...args)
    }
    case 'ArrayExpression': {
      const out: unknown[] = []
      for (const element of inner.elements as Array<Node | null>) {
        if (!element) {
          continue
        }
        if (element.type === 'SpreadElement') {
          const spread = evaluate(ctx, element.argument, params, seen)
          if (!Array.isArray(spread)) {
            return FAIL
          }
          out.push(...spread)
        } else {
          const value = evaluate(ctx, element, params, seen)
          if (value === FAIL) {
            return FAIL
          }
          out.push(value)
        }
      }
      return out
    }
    case 'ObjectExpression': {
      const out: Record<string, unknown> = {}
      for (const property of inner.properties as Node[]) {
        if (property.type === 'SpreadElement') {
          const spread = evaluate(ctx, property.argument, params, seen)
          if (spread === FAIL || typeof spread !== 'object') {
            return FAIL
          }
          Object.assign(out, spread)
          continue
        }
        const key = propertyKey(property)
        const value = key === undefined ? FAIL : evaluate(ctx, property.value, params, seen)
        if (value === FAIL) {
          return FAIL
        }
        out[key!] = value
      }
      return out
    }
    default:
      return FAIL
  }
}

// Positions cover the class as written in the file, escapes included; the class itself is unescaped
function literalTokens(text: string, offset: number, template?: true): Token[] {
  const tokens: Token[] = []
  for (const match of text.matchAll(/\S+/g)) {
    const start = offset + match.index
    tokens.push({ kind: 'literal', classes: [match[0].replace(/\\(.)/g, '$1')], start, end: start + match[0].length, ...(template ? { template } : {}) })
  }
  return tokens
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

type Fragment = { text: string } | { expression: Node }

function templateTokens(ctx: Context, node: Node, params: Record<string, unknown>): Token[] {
  const { code } = ctx
  const expressions = node.expressions as Node[]
  const parts: Array<{ text: string, offset: number } | { expression: Node, start: number, end: number }> = []

  let cursor = node.start + 1
  for (const expression of expressions) {
    const open = code.lastIndexOf('${', expression.start)
    parts.push({ text: code.slice(cursor, open), offset: cursor })
    const close = code.indexOf('}', expression.end) + 1
    parts.push({ expression, start: open, end: close })
    cursor = close
  }
  parts.push({ text: code.slice(cursor, node.end - 1), offset: cursor })

  const raw: Array<{ start: number, end: number, fragments: Fragment[] }> = []
  let current: { start: number, end: number, fragments: Fragment[] } | null = null
  const flush = () => {
    if (current) {
      raw.push(current)
      current = null
    }
  }

  for (const part of parts) {
    if ('expression' in part) {
      current ??= { start: part.start, end: part.end, fragments: [] }
      current.fragments.push({ expression: part.expression })
      current.end = part.end
      continue
    }
    for (let i = 0; i < part.text.length; i++) {
      const char = part.text[i]!
      if (/\s/.test(char)) {
        flush()
        continue
      }
      current ??= { start: part.offset + i, end: part.offset + i + 1, fragments: [] }
      const last = current.fragments.at(-1)
      if (last && 'text' in last) {
        last.text += char
      } else {
        current.fragments.push({ text: char })
      }
      current.end = part.offset + i + 1
    }
  }
  flush()

  return raw.map((token) => {
    const expressionsIn = token.fragments.filter((fragment): fragment is { expression: Node } => 'expression' in fragment)
    if (!expressionsIn.length) {
      return { kind: 'literal', classes: [code.slice(token.start, token.end).replace(/\\(.)/g, '$1')], start: token.start, end: token.end, template: true }
    }

    const helper = expressionsIn.map(fragment => helperOf(ctx, fragment.expression)).find(Boolean) ?? null
    const values = token.fragments.map(fragment => 'text' in fragment ? fragment.text : evaluate(ctx, fragment.expression, params))
    const base = { kind: 'locked' as const, start: token.start, end: token.end, helper, expression: code.slice(token.start, token.end) }

    if (!values.includes(FAIL)) {
      return { ...base, classes: splitClasses(values.join('')) }
    }

    const pattern = new RegExp(`^${token.fragments.map((fragment, index) => 'text' in fragment ? escapeRegExp(fragment.text) : values[index] === FAIL ? '\\S+' : escapeRegExp(String(values[index]))).join('')}$`)
    return { ...base, classes: [], pattern }
  })
}

function collect(ctx: Context, node: Node, params: Record<string, unknown>): Token[] {
  const inner = unwrap(node)
  switch (inner.type) {
    case 'Literal':
      return typeof inner.value === 'string' ? literalTokens(ctx.code.slice(inner.start + 1, inner.end - 1), inner.start + 1) : []
    case 'TemplateLiteral':
      return templateTokens(ctx, inner, params)
    case 'ArrayExpression':
      return (inner.elements as Array<Node | null>).flatMap(element => element ? collect(ctx, element.type === 'SpreadElement' ? element.argument : element, params) : [])
    case 'LogicalExpression':
      return inner.operator === '&&' ? collect(ctx, inner.right, params) : [...collect(ctx, inner.left, params), ...collect(ctx, inner.right, params)]
    case 'ConditionalExpression':
      return [...collect(ctx, inner.consequent, params), ...collect(ctx, inner.alternate, params)]
    case 'ArrowFunctionExpression':
    case 'FunctionExpression': {
      const returned = returnedNode(inner)
      return returned ? collect(ctx, returned, params) : []
    }
    case 'CallExpression': {
      const callee = unwrap(inner.callee)
      if (callee.type === 'MemberExpression' && !callee.computed && callee.property.name === 'join' && unwrap(callee.object).type === 'ArrayExpression') {
        return collect(ctx, callee.object, params)
      }
    }
    // falls through
    default: {
      const value = evaluate(ctx, inner, params)
      const root = rootIdentifier(inner)
      return [{
        kind: 'locked',
        classes: value === FAIL ? null : splitClasses(value),
        start: inner.start,
        end: inner.end,
        helper: root && ctx.inheritedParams.has(root) ? helperOf(ctx, ctx.inherited!) : helperOf(ctx, inner),
        expression: ctx.code.slice(inner.start, inner.end)
      }]
    }
  }
}

function toClass(ctx: Context, name: string, token: Token): ThemeClass {
  const location = locate(ctx, token.start, token.end)
  if (token.kind === 'literal') {
    return { class: name, kind: 'literal', ...location, ...(token.template ? { template: true } : {}) }
  }
  return { class: name, kind: 'locked', helper: token.helper ?? null, expression: token.expression ?? '', ...location }
}

function attribute(ctx: Context, classes: string[], origin: Origin, params: Record<string, unknown>): ThemeClass[] {
  let tokens: Token[]
  let fallback: Node
  if ('node' in origin) {
    tokens = collect(ctx, origin.node, params)
    fallback = origin.node
  } else if ('via' in origin) {
    tokens = [{ kind: 'locked', classes: null, start: origin.via.start, end: origin.via.end, helper: helperOf(ctx, origin.via), expression: ctx.code.slice(origin.via.start, origin.via.end) }]
    fallback = origin.via
  } else {
    tokens = []
    fallback = origin.none
  }

  const remaining = tokens.map(token => token.classes ? [...token.classes] : null)

  return classes.map((name) => {
    let index = remaining.findIndex(left => left?.includes(name))
    if (index !== -1) {
      const left = remaining[index]!
      left.splice(left.indexOf(name), 1)
      return toClass(ctx, name, tokens[index]!)
    }
    index = tokens.findIndex(token => token.pattern?.test(name))
    if (index === -1) {
      index = tokens.findIndex(token => token.classes === null)
    }
    if (index !== -1) {
      return toClass(ctx, name, tokens[index]!)
    }
    const from = ctx.inherited ?? fallback
    return toClass(ctx, name, {
      kind: 'locked',
      classes: null,
      start: from.start,
      end: from.end,
      helper: ctx.inherited ? helperOf(ctx, ctx.inherited) : null,
      expression: ctx.code.slice(from.start, from.end)
    })
  })
}

function child(ctx: Context, origin: Origin, key: string): Origin {
  if (!('node' in origin)) {
    return origin
  }
  let node = unwrap(origin.node)
  if (isFunction(node)) {
    node = returnedNode(node) ?? node
  }
  if (node.type !== 'ObjectExpression') {
    return { via: unwrap(origin.node) }
  }
  const found = findProperty(node, key)
  if (found) {
    return { node: found }
  }
  let unresolved: Node | null = null
  for (const property of [...(node.properties as Node[])].reverse()) {
    if (property.type !== 'SpreadElement') {
      continue
    }
    const argument = unwrap(property.argument)
    const value = evaluate(ctx, argument, {})
    if (value === FAIL) {
      unresolved ??= argument
    } else if (value && typeof value === 'object' && key in value) {
      return { via: argument }
    }
  }
  const unresolvedRoot = unresolved ? rootIdentifier(unresolved) : null
  if (unresolved && !(unresolvedRoot && ctx.inheritedParams.has(unresolvedRoot)) && (helperOf(ctx, unresolved) || !ctx.inherited)) {
    return { via: unresolved }
  }
  return ctx.inherited ? { via: ctx.inherited } : { none: node }
}

function originNode(origin: Origin) {
  return 'node' in origin ? origin.node : 'via' in origin ? origin.via : origin.none
}

function functionValueParams(node: unknown, found = new Set<string>()) {
  if (Array.isArray(node)) {
    node.forEach(item => functionValueParams(item, found))
  } else if (node && typeof node === 'object') {
    const item = node as Node
    if (item.type === 'Property' && item.value && isFunction(unwrap(item.value)) && unwrap(item.value).params[0]?.type === 'Identifier') {
      found.add(unwrap(item.value).params[0].name)
    }
    for (const key in item) {
      if (key !== 'type' && key !== 'start' && key !== 'end') {
        functionValueParams(item[key], found)
      }
    }
  }
  return found
}

function isFunction(node: Node) {
  return node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression' || node.type === 'FunctionDeclaration'
}

function returnedNode(fn: Node): Node | null {
  const body = unwrap(fn.body)
  if (body.type !== 'BlockStatement') {
    return body
  }
  const returned = (body.body as Node[]).find(item => item.type === 'ReturnStatement')
  return returned?.argument ? unwrap(returned.argument) : null
}

function addConsts(locals: Map<string, Node>, statements: Node[]) {
  for (const statement of statements) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement
    if (declaration?.type !== 'VariableDeclaration' || declaration.kind !== 'const') {
      continue
    }
    for (const declarator of declaration.declarations as Node[]) {
      if (declarator.id.type === 'Identifier' && declarator.init) {
        locals.set(declarator.id.name, declarator.init)
      }
    }
  }
}

/**
 * The theme's own object, and the expression it inherits the rest from: `defuFn({ … }, input(options))`
 * inherits from `input(options)`, `(options) => editorSuggestionMenu(options)` inherits everything.
 */
export function themeRoot(program: Node, locals: Map<string, Node>): { object: Node | null, inherited: Node | null } {
  for (const statement of program.body as Node[]) {
    if (statement.type !== 'ExportDefaultDeclaration') {
      continue
    }
    let declaration: Node | null = unwrap(statement.declaration)
    if (isFunction(declaration)) {
      const body = unwrap(declaration.body)
      if (body.type === 'BlockStatement') {
        addConsts(locals, body.body)
      }
      declaration = returnedNode(declaration)
    }
    if (declaration?.type === 'ObjectExpression') {
      return { object: declaration, inherited: null }
    }
    if (declaration?.type === 'CallExpression') {
      const args = (declaration.arguments as Node[]).map(unwrap)
      const object = args.find(arg => arg.type === 'ObjectExpression') ?? null
      return { object, inherited: object ? args.find(arg => arg !== object) ?? null : declaration }
    }
  }
  throw new Error('No theme object in the default export')
}

function compoundEntries(array: Node | undefined): CompoundEntry[] {
  if (!array || array.type !== 'ArrayExpression') {
    return []
  }
  return (array.elements as Array<Node | null>).filter(Boolean).map((element) => {
    const item = element!
    if (item.type !== 'SpreadElement') {
      const node = unwrap(item)
      return node.type === 'ObjectExpression' ? { node, via: null, repeat: false } : { node: null, via: node, repeat: false }
    }
    const argument = unwrap(item.argument)
    const callee = argument.type === 'CallExpression' ? unwrap(argument.callee) : null
    const callback = argument.arguments?.[0] ? unwrap(argument.arguments[0]) : null
    if (callee?.type === 'MemberExpression' && !callee.computed && callee.property.name === 'map'
      && callback && (callback.type === 'ArrowFunctionExpression' || callback.type === 'FunctionExpression')) {
      const param = callback.params[0]?.type === 'Identifier' ? callback.params[0].name as string : undefined
      const body = returnedNode(callback)
      if (body?.type === 'ObjectExpression') {
        return { node: body, via: null, repeat: true, param }
      }
    }
    return { node: null, via: argument, repeat: true }
  })
}

function conditionKeys(item: Record<string, unknown>) {
  return Object.keys(item).filter(key => key !== 'class' && key !== 'className').sort()
}

function bindParams(entry: CompoundEntry, item: Record<string, unknown>) {
  const params: Record<string, unknown> = {}
  if (!entry.node || !entry.param) {
    return params
  }
  for (const property of entry.node.properties as Node[]) {
    const key = propertyKey(property)
    const value = property.value ? unwrap(property.value) : null
    if (key && value?.type === 'Identifier' && value.name === entry.param) {
      params[entry.param] = item[key]
    }
  }
  return params
}

function matches(ctx: Context, entry: CompoundEntry, item: Record<string, unknown>, exact: boolean) {
  if (!entry.node) {
    return !exact
  }
  const params = bindParams(entry, item)
  const keys: string[] = []
  for (const property of entry.node.properties as Node[]) {
    const key = propertyKey(property)
    if (!key) {
      continue
    }
    if (key === 'class' || key === 'className') {
      if (exact && !sameValue(evaluate(ctx, property.value, params), item[key])) {
        return false
      }
      continue
    }
    keys.push(key)
    const value = evaluate(ctx, property.value, params)
    if (value !== FAIL && !sameValue(value, item[key])) {
      return false
    }
  }
  return sameValue(keys.sort(), conditionKeys(item))
}

function alignCompounds(ctx: Context, entries: CompoundEntry[], items: Array<Record<string, unknown>>) {
  const aligned: Array<CompoundEntry | null> = []
  let pointer = 0
  for (const item of items) {
    let found = -1
    for (let q = pointer; q < entries.length; q++) {
      const entry = entries[q]!
      if (!matches(ctx, entry, item, false)) {
        continue
      }
      const next = entries[q + 1]
      found = entry.repeat && next && !next.repeat && matches(ctx, next, item, true) ? q + 1 : q
      break
    }
    if (found === -1) {
      aligned.push(null)
      continue
    }
    aligned.push(entries[found]!)
    pointer = entries[found]!.repeat ? found : found + 1
  }
  return aligned
}

function importsOf(code: string, file: string) {
  const imports = new Map<string, ImportBinding>()
  for (const statement of parseSync(file, code).module.staticImports) {
    for (const entry of statement.entries) {
      if (entry.isType) {
        continue
      }
      const imported = entry.importName.kind === 'Default' ? 'default' : entry.importName.kind === 'NamespaceObject' ? '*' : entry.importName.name!
      imports.set(entry.localName.value, { request: statement.moduleRequest.value, imported })
    }
  }
  return imports
}

function resolveRequest(id: string, request: string) {
  if (!request.startsWith('.')) {
    return null
  }
  return posix.join(posix.dirname(id), request).replace(/\.[cm]?[jt]s$/, '')
}

const importIndexCache = new Map<string, { code: string, entries: Array<{ module: string, imported: string }> }>()

function importIndex(file: { id: string, code: string }) {
  const cached = importIndexCache.get(file.id)
  if (cached?.code === file.code) {
    return cached.entries
  }
  const entries: Array<{ module: string, imported: string }> = []
  for (const binding of importsOf(file.code, `${file.id}.ts`).values()) {
    const module = resolveRequest(file.id, binding.request)
    if (module) {
      entries.push({ module, imported: binding.imported })
    }
  }
  importIndexCache.set(file.id, { code: file.code, entries })
  return entries
}

function sharedWith(input: ThemeSourceInput, module: string, imported: string) {
  return input.themeFiles
    .filter(file => file.id !== input.id && !file.id.startsWith('utils/') && file.id !== 'index' && !file.id.endsWith('/index'))
    .filter(file => importIndex(file).some(entry => entry.module === module && entry.imported === imported))
    .map(file => file.id)
    .sort()
}

/**
 * Maps every class of an evaluated theme back to the theme file: a literal string (with its location) or a
 * locked value computed by a helper, an expression or a template placeholder. Layers use the inspector's
 * `source` (`slot`, `variant:<key>=<value>`, `compound:<index>` in the evaluated `compoundVariants`) plus the part.
 */
export function buildThemeSourceMap(input: ThemeSourceInput): ThemeSourceMap {
  const { id, code, evaluated } = input
  const path = `src/theme/${id}.ts`
  const program = parseSync(`${id}.ts`, code).program as unknown as Node
  const locals = new Map<string, Node>()
  addConsts(locals, program.body)
  const { object, inherited } = themeRoot(program, locals)
  const ctx: Context = {
    id,
    code,
    lineStarts: lineStartsOf(code),
    imports: importsOf(code, `${id}.ts`),
    locals,
    modules: input.modules,
    helpers: new Set(),
    inherited,
    inheritedParams: inherited && object ? functionValueParams(object) : new Set()
  }
  const layers: ThemeLayer[] = []

  const emit = (source: string, part: string, layer: string, origin: Origin, value: unknown, params: Record<string, unknown> = {}, repeat = false) => {
    const classes = splitClasses(value)
    if (!classes.length) {
      return
    }
    const at = originNode(origin)
    layers.push({
      layer,
      source,
      part,
      ...(repeat ? { repeat: true as const } : {}),
      at: locate(ctx, at.start, at.end),
      classes: attribute(ctx, classes, origin, params)
    })
  }

  const emitValue = (source: string, origin: Origin, value: unknown, params: Record<string, unknown> = {}, repeat = false) => {
    if (isClassValue(value)) {
      emit(source, 'base', source, origin, value, params, repeat)
      return
    }
    if (value && typeof value === 'object') {
      for (const [part, partValue] of Object.entries(value)) {
        emit(source, part, `${source}:${part}`, child(ctx, origin, part), partValue, params, repeat)
      }
    }
  }

  const rootOrigin: Origin = object ? { node: object } : { via: inherited! }

  if (evaluated.slots && typeof evaluated.slots === 'object') {
    const slotsOrigin = child(ctx, rootOrigin, 'slots')
    for (const [part, value] of Object.entries(evaluated.slots as Record<string, unknown>)) {
      emit('slot', part, `slot:${part}`, child(ctx, slotsOrigin, part), value)
    }
  } else if (evaluated.base !== undefined) {
    emit('slot', 'base', 'slot:base', child(ctx, rootOrigin, 'base'), evaluated.base)
  }

  if (evaluated.variants && typeof evaluated.variants === 'object') {
    const variantsOrigin = child(ctx, rootOrigin, 'variants')
    for (const [key, values] of Object.entries(evaluated.variants as Record<string, Record<string, unknown>>)) {
      const keyOrigin = child(ctx, variantsOrigin, key)
      for (const [name, value] of Object.entries(values ?? {})) {
        emitValue(`variant:${key}=${name}`, child(ctx, keyOrigin, name), value)
      }
    }
  }

  const items = Array.isArray(evaluated.compoundVariants) ? evaluated.compoundVariants as Array<Record<string, unknown>> : []
  if (items.length) {
    const compoundsOrigin = child(ctx, rootOrigin, 'compoundVariants')
    const compoundsNode = originNode(compoundsOrigin)
    const aligned = alignCompounds(ctx, compoundEntries('node' in compoundsOrigin ? compoundsOrigin.node : undefined), items)
    items.forEach((item, index) => {
      const entry = aligned[index]
      const key = 'class' in item ? 'class' : 'className'
      const params = entry ? bindParams(entry, item) : {}
      const origin: Origin = entry?.node ? child(ctx, { node: entry.node }, key) : { via: entry?.via ?? compoundsNode }
      emitValue(`compound:${index}`, entry ? origin : { none: compoundsNode }, item[key], params, entry?.repeat ?? false)
    })
  }

  const helpers: Record<string, ThemeHelper> = {}
  for (const name of [...ctx.helpers].sort()) {
    const binding = ctx.imports.get(name)
    const module = binding ? resolveRequest(id, binding.request) : null
    helpers[name] = binding && module
      ? { from: `src/theme/${module}.ts`, sharedWith: sharedWith(input, module, binding.imported) }
      : { from: binding?.request ?? path, sharedWith: [] }
  }

  return { path, layers, helpers }
}
