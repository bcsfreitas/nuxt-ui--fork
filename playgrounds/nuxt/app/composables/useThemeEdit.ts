import { computed, inject, provide, readonly, ref, shallowRef, toValue, watch } from 'vue'
import type { ComputedRef, InjectionKey, MaybeRefOrGetter, Ref } from 'vue'

/** One class swap at a scope, as `POST /api/theme-edit` takes it */
export interface ThemeEditRequest {
  /** Theme slot the class belongs to (`row.part`) */
  part: string
  /** The class as shown in the row */
  from: string
  /** One class */
  to: string
  /** "Applies to": variant key → value; `{}` = every instance */
  scope: Record<string, string | boolean>
  /** Also rewrite the narrower rules inside the scope that would override `to` */
  replaceToo?: boolean
  /** `row.source`; picks the rule when the class sits in several */
  source?: string
}

export interface ThemeEditBody extends ThemeEditRequest {
  route: string
  /** The Theme buffer */
  content: string
}

export interface ThemeEditResult {
  /** The Theme buffer with the edit applied */
  content: string
  /** Where the class was written: `slot`, `variant:<k>=<v>`, `compound:<i>` or `compound:new` */
  target: string
  /** Narrower rules rewritten with `replaceToo` */
  rewritten: string[]
  /** Narrower rules left alone because they also reach instances outside the scope */
  skipped: string[]
}

/** An edit applied to the buffer since the last save */
export interface AppliedThemeEdit extends ThemeEditRequest {
  target: string
  /** Narrower rules `replaceToo` rewrote to `to` */
  rewritten: string[]
}

export interface ThemeEdit {
  /** The Theme buffer */
  buffer: Readonly<Ref<string>>
  /** Whether the buffer differs from the saved file */
  dirty: ComputedRef<boolean>
  /** Edits applied since the buffer last matched the saved file */
  edits: ComputedRef<AppliedThemeEdit[]>
  /** Unsaved changes: the applied edits, or 1 when the buffer was only edited by hand */
  count: ComputedRef<number>
  pending: Ref<boolean>
  /** Whether an unsaved edit changed this class of this part (as `from` or `to`) */
  isEdited: (part: string, cls: string) => boolean
  /** Applies the edit to the buffer; on refusal reports the server message and returns `undefined` */
  applyEdit: (edit: ThemeEditRequest) => Promise<ThemeEditResult | undefined>
}

export class ThemeEditRequestError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export interface ThemeEditOptions {
  /** The Theme buffer (`files.theme.code`) */
  code: Ref<string>
  /** The theme file as last loaded or saved */
  saved: MaybeRefOrGetter<string>
  /** The page route (`/components/button`) */
  route: MaybeRefOrGetter<string | undefined>
  request?: (body: ThemeEditBody) => Promise<ThemeEditResult>
  onError?: (message: string) => void
}

export async function postThemeEdit(body: ThemeEditBody): Promise<ThemeEditResult> {
  const response = await fetch('/api/theme-edit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  })
  const data = await response.json().catch(() => undefined)
  if (!response.ok) {
    throw new ThemeEditRequestError(response.status, data?.message || data?.statusMessage || response.statusText || 'The edit failed')
  }
  return data as ThemeEditResult
}

/**
 * Applies class edits to the Theme buffer through `POST /api/theme-edit` and keeps the list of unsaved edits.
 * The list empties as soon as the buffer matches the saved file again (Save, Revert, or undoing by hand),
 * and when the saved file or the route changes.
 */
export function createThemeEdit(options: ThemeEditOptions): ThemeEdit {
  const { code, request = postThemeEdit, onError } = options
  const log = shallowRef<AppliedThemeEdit[]>([])
  const pending = ref(false)
  const dirty = computed(() => code.value !== toValue(options.saved))
  const edits = computed(() => log.value)
  const count = computed(() => dirty.value ? Math.max(log.value.length, 1) : 0)
  let queue: Promise<unknown> = Promise.resolve()

  // Synchronous, so a later manual edit never finds the log of a saved or reverted buffer
  const forget = () => {
    log.value = []
  }
  watch(dirty, (value) => {
    if (!value) {
      forget()
    }
  }, { flush: 'sync' })
  watch(() => [toValue(options.saved), toValue(options.route)], forget, { flush: 'sync' })

  async function run(edit: ThemeEditRequest) {
    const route = toValue(options.route)
    if (!route) {
      return
    }
    const content = code.value
    try {
      const result = await request({ ...edit, route, content })
      if (code.value !== content || toValue(options.route) !== route) {
        onError?.('The theme changed while the edit was running')
        return
      }
      code.value = result.content
      if (dirty.value) {
        log.value = [...log.value, { ...edit, target: result.target, rewritten: result.rewritten }]
      }
      return result
    } catch (error) {
      onError?.(error instanceof Error ? error.message : 'The edit failed')
    }
  }

  function applyEdit(edit: ThemeEditRequest) {
    const next = queue.then(() => {
      pending.value = true
      return run(edit)
    }).finally(() => {
      pending.value = false
    })
    queue = next
    return next
  }

  function isEdited(part: string, cls: string) {
    return edits.value.some(edit => edit.part === part && (edit.from === cls || edit.to === cls))
  }

  return { buffer: readonly(code), dirty, edits, count, pending, isEdited, applyEdit }
}

const themeEditKey: InjectionKey<ThemeEdit> = Symbol('theme-edit')

/** Shares the Design tab's `ThemeEdit` with the components inside it (class rows, popover) */
export function provideThemeEdit(edit: ThemeEdit) {
  provide(themeEditKey, edit)
  return edit
}

/** The Design tab's `ThemeEdit`: `useThemeEdit()?.applyEdit({ part, from, to, scope, replaceToo, source })` */
export function useThemeEdit() {
  return inject(themeEditKey, undefined)
}
