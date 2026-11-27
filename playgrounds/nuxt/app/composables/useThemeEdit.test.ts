import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { createThemeEdit, ThemeEditRequestError } from './useThemeEdit'
import type { ThemeEditBody, ThemeEditResult } from './useThemeEdit'

const saved = 'export default { slots: { base: \'rounded-md\' } }\n'
const radius = { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: { variant: 'solid', color: 'primary' }, source: 'slot' }

function setup(respond: (body: ThemeEditBody) => ThemeEditResult | Promise<ThemeEditResult>) {
  const code = ref(saved)
  const file = ref(saved)
  const bodies: ThemeEditBody[] = []
  const errors: string[] = []
  const edit = createThemeEdit({
    code,
    saved: () => file.value,
    route: () => '/components/button',
    request: async (body) => {
      bodies.push(structuredClone(body))
      return respond(body)
    },
    onError: message => errors.push(message)
  })
  return { code, file, bodies, errors, edit }
}

const swap = (body: ThemeEditBody): ThemeEditResult => ({
  content: body.content.replace(body.from, body.to),
  target: 'compound:new',
  rewritten: [],
  skipped: []
})

describe('createThemeEdit', () => {
  it('posts the buffer and puts the returned text into it', async () => {
    const { code, bodies, edit } = setup(swap)

    const result = await edit.applyEdit(radius)

    expect(bodies).toEqual([{ route: '/components/button', content: saved, ...radius }])
    expect(code.value).toBe('export default { slots: { base: \'rounded-full\' } }\n')
    expect(result).toEqual({ content: code.value, target: 'compound:new', rewritten: [], skipped: [] })
    expect(edit.count.value).toBe(1)
    expect(edit.isEdited('base', 'rounded-md')).toBe(true)
    expect(edit.isEdited('base', 'rounded-full')).toBe(true)
    expect(edit.isEdited('label', 'rounded-md')).toBe(false)
    expect(edit.isEdited('base', 'text-sm')).toBe(false)
  })

  it('chains edits on the unsaved buffer and counts each one', async () => {
    const { code, bodies, edit } = setup(swap)

    await edit.applyEdit(radius)
    await edit.applyEdit({ ...radius, from: 'rounded-full', to: 'rounded-none' })

    expect(bodies[1]!.content).toBe('export default { slots: { base: \'rounded-full\' } }\n')
    expect(code.value).toBe('export default { slots: { base: \'rounded-none\' } }\n')
    expect(edit.count.value).toBe(2)
    expect(edit.edits.value.map(applied => applied.target)).toEqual(['compound:new', 'compound:new'])
  })

  it('logs the narrower rules a Replace too rewrote', async () => {
    const { edit } = setup(body => ({ ...swap(body), rewritten: ['compound:36', 'compound:37'] }))

    await edit.applyEdit({ ...radius, replaceToo: true })

    expect(edit.edits.value).toEqual([expect.objectContaining({ replaceToo: true, target: 'compound:new', rewritten: ['compound:36', 'compound:37'] })])
  })

  it('runs edits applied at the same time one after the other', async () => {
    const { code, bodies, edit } = setup(swap)

    await Promise.all([
      edit.applyEdit(radius),
      edit.applyEdit({ ...radius, from: 'rounded-full', to: 'rounded-none' })
    ])

    expect(bodies[1]!.content).toContain('rounded-full')
    expect(code.value).toContain('rounded-none')
    expect(edit.count.value).toBe(2)
  })

  it('keeps the buffer and reports the server message when the edit is refused', async () => {
    const { code, errors, edit } = setup(() => {
      throw new ThemeEditRequestError(400, 'The class py-(--py) is locked: it comes from controlPadding')
    })

    const result = await edit.applyEdit({ ...radius, from: 'py-(--py)' })

    expect(result).toBeUndefined()
    expect(code.value).toBe(saved)
    expect(errors).toEqual(['The class py-(--py) is locked: it comes from controlPadding'])
    expect(edit.count.value).toBe(0)
  })

  it('does not overwrite a buffer that changed while the edit was running', async () => {
    let release!: () => void
    const { code, errors, edit } = setup(async (body) => {
      await new Promise<void>((resolve) => {
        release = resolve
      })
      return swap(body)
    })

    const pending = edit.applyEdit(radius)
    await Promise.resolve()
    code.value = `${saved}// typed in the Code tab\n`
    release()

    expect(await pending).toBeUndefined()
    expect(code.value).toBe(`${saved}// typed in the Code tab\n`)
    expect(errors).toHaveLength(1)
    expect(edit.edits.value).toEqual([])
  })

  it('forgets the edits once the buffer matches the saved file again', async () => {
    const { code, file, edit } = setup(swap)

    await edit.applyEdit(radius)
    code.value = file.value
    expect(edit.count.value).toBe(0)
    expect(edit.isEdited('base', 'rounded-md')).toBe(false)

    await edit.applyEdit(radius)
    file.value = code.value
    expect(edit.count.value).toBe(0)

    await edit.applyEdit({ ...radius, from: 'rounded-full', to: 'rounded-none' })
    expect(edit.count.value).toBe(1)
  })

  it('does not bring a saved edit back after a manual edit', async () => {
    const { code, file, edit } = setup(swap)

    await edit.applyEdit(radius)
    file.value = code.value
    code.value = `${code.value}// typed in the Code tab\n`

    expect(edit.edits.value).toEqual([])
    expect(edit.count.value).toBe(1)
    expect(edit.isEdited('base', 'rounded-md')).toBe(false)
  })

  it('does not bring a reverted edit back after a manual edit', async () => {
    const { code, file, edit } = setup(swap)

    await edit.applyEdit(radius)
    code.value = file.value
    code.value = `${code.value}// typed in the Code tab\n`

    expect(edit.edits.value).toEqual([])
    expect(edit.count.value).toBe(1)
    expect(edit.isEdited('base', 'rounded-full')).toBe(false)
  })

  it('forgets the edits when the saved file or the route changes', async () => {
    const code = ref(saved)
    const file = ref(saved)
    const route = ref('/components/button')
    const edit = createThemeEdit({ code, saved: () => file.value, route: () => route.value, request: async body => swap(body) })

    await edit.applyEdit(radius)
    file.value = `${saved}// saved elsewhere\n`
    expect(edit.edits.value).toEqual([])

    await edit.applyEdit({ ...radius, from: 'rounded-full', to: 'rounded-none' })
    expect(edit.edits.value).toHaveLength(1)
    route.value = '/components/badge'
    expect(edit.edits.value).toEqual([])
  })

  it('does not log an edit that brings the buffer back to the saved file', async () => {
    const { code, file, edit } = setup(body => ({ ...swap(body), content: file.value }))

    code.value = `${saved}// typed\n`
    await edit.applyEdit(radius)
    code.value = `${code.value}// typed again\n`

    expect(edit.edits.value).toEqual([])
  })

  it('exposes the buffer and whether it differs from the saved file', () => {
    const { code, edit } = setup(swap)

    expect(edit.dirty.value).toBe(false)
    code.value = `${saved}// typed\n`
    expect(edit.dirty.value).toBe(true)
    expect(edit.buffer.value).toBe(code.value)
  })

  it('counts an edit typed in the Code tab as one change', () => {
    const { code, edit } = setup(swap)

    code.value = `${saved}// typed\n`

    expect(edit.count.value).toBe(1)
    expect(edit.edits.value).toEqual([])
  })
})
