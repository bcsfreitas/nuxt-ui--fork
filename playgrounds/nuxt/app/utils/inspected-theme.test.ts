import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { createInspectedTheme } from './inspected-theme'
import type { InspectedTheme } from './inspected-theme'
import { resolveDesignTarget } from './design-target'

const saved = 'export default { slots: { base: \'rounded-md\' } }\n'
const built = (label: string): InspectedTheme => ({ theme: { slots: { base: label } }, map: { path: label, layers: [] } as any })

function setup({ failBuffer = false } = {}) {
  const path = ref('/components/button')
  const buffer = ref<string | undefined>(saved)
  const file = ref(saved)
  const updates = ref(0)
  const calls: string[] = []
  const scope = effectScope()
  const inspected = scope.run(() => createInspectedTheme({
    target: () => resolveDesignTarget(path.value),
    buffer: () => buffer.value,
    saved: () => file.value,
    updates,
    loadBuilt: async (slug, fresh) => {
      calls.push(`built ${slug}${fresh ? ' fresh' : ''}`)
      return built(`built ${slug}`)
    },
    loadBuffer: async (slug, content) => {
      calls.push(`buffer ${slug} ${content}`)
      if (failBuffer) {
        throw new Error('theme-map 422')
      }
      return built(content)
    }
  }))!
  return { path, buffer, file, updates, calls, scope, ...inspected }
}

async function settle() {
  await vi.runAllTimersAsync()
  await nextTick()
}

describe('createInspectedTheme', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the built theme while the buffer is clean', async () => {
    const { theme, map, calls } = setup()
    await settle()

    expect(theme.value).toEqual({ slots: { base: 'built button' } })
    expect(map.value).toEqual(built('built button').map)
    expect(calls).toEqual(['built button'])
  })

  it('follows the unsaved buffer after a short wait, through two edits of the same row', async () => {
    const { buffer, theme, map, calls } = setup()
    await settle()

    buffer.value = saved.replace('rounded-md', 'rounded-full')
    await nextTick()
    expect(theme.value?.slots).toEqual({ base: 'built button' })
    await settle()
    expect(theme.value?.slots).toEqual({ base: buffer.value })
    expect(map.value).toEqual(built(buffer.value!).map)

    buffer.value = `${buffer.value}compoundVariants: [{ variant: 'solid', class: 'rounded-sm' }]\n`
    await settle()
    expect(theme.value?.slots).toEqual({ base: buffer.value })
    expect(calls).toHaveLength(3)
  })

  it('evaluates only the last buffer when it changes quickly', async () => {
    const { buffer, theme, calls } = setup()
    await settle()

    buffer.value = `${saved}// a`
    await nextTick()
    await vi.advanceTimersByTimeAsync(50)
    buffer.value = `${saved}// ab`
    await settle()

    expect(calls).toEqual(['built button', `buffer button ${saved}// ab`])
    expect(theme.value?.slots).toEqual({ base: `${saved}// ab` })
  })

  it('drops a buffer result that arrives after a newer change', async () => {
    let release!: () => void
    const path = ref('/components/button')
    const buffer = ref(`${saved}// a`)
    const scope = effectScope()
    const { theme } = scope.run(() => createInspectedTheme({
      target: () => resolveDesignTarget(path.value),
      buffer: () => buffer.value,
      saved: () => saved,
      loadBuilt: async () => built('built'),
      loadBuffer: async (_, content) => {
        if (content.endsWith('// a')) {
          await new Promise<void>((resolve) => {
            release = resolve
          })
        }
        return built(content)
      }
    }))!
    await nextTick()

    buffer.value = saved
    await settle()
    release()
    await settle()

    expect(theme.value?.slots).toEqual({ base: 'built' })
    scope.stop()
  })

  it('goes back to the built theme on Revert', async () => {
    const { buffer, theme, calls } = setup()
    await settle()
    buffer.value = `${saved}// typed`
    await settle()

    buffer.value = saved
    await settle()

    expect(theme.value?.slots).toEqual({ base: 'built button' })
    expect(calls.at(-1)).toBe('built button fresh')
  })

  it('keeps the buffer result on Save until the built module updates', async () => {
    const { buffer, file, updates, theme, calls } = setup()
    await settle()
    buffer.value = `${saved}// typed`
    await settle()

    file.value = buffer.value
    await settle()
    expect(theme.value?.slots).toEqual({ base: `${saved}// typed` })
    expect(calls).toHaveLength(2)

    updates.value++
    await settle()
    expect(theme.value?.slots).toEqual({ base: 'built button' })
  })

  it('keeps the last result while the buffer does not evaluate', async () => {
    const { buffer, theme, calls } = setup({ failBuffer: true })
    await settle()

    buffer.value = `${saved}// half typed {`
    await settle()

    expect(theme.value?.slots).toEqual({ base: 'built button' })
    expect(calls).toHaveLength(2)
  })

  it('shows the buffer at once when a component opens with unsaved changes (Design → Code → Design)', async () => {
    const buffer = ref(`${saved}// typed`)
    const scope = effectScope()
    const { theme } = scope.run(() => createInspectedTheme({
      target: () => resolveDesignTarget('/components/button'),
      buffer: () => buffer.value,
      saved: () => saved,
      loadBuilt: async () => built('built'),
      loadBuffer: async (_, content) => built(content)
    }))!
    await Promise.resolve()
    await Promise.resolve()

    expect(theme.value?.slots).toEqual({ base: buffer.value })
    scope.stop()
  })

  it('uses the built theme while the buffer belongs to another component', async () => {
    const { path, buffer, theme, calls } = setup()
    await settle()

    path.value = '/components/badge'
    buffer.value = undefined
    await settle()

    expect(theme.value?.slots).toEqual({ base: 'built badge' })
    expect(calls.at(-1)).toBe('built badge fresh')
  })

  it('stops waiting when the scope is disposed', async () => {
    const { buffer, scope, calls } = setup()
    await settle()

    buffer.value = `${saved}// typed`
    await nextTick()
    scope.stop()
    await settle()

    expect(calls).toEqual(['built button'])
  })
})
