<script setup lang="ts">
import type { HighlighterGeneric } from 'shiki'
import type { TabsItem } from '@nuxt/ui'
import { createHighlighter } from 'shiki'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import { useEventListener } from '@vueuse/core'
import DesignTab from './code-panel/DesignTab.vue'
import { useDesignTarget } from '../composables/useDesignTarget'
import { createThemeEdit, provideThemeEdit } from '../composables/useThemeEdit'
import { useDesignPreview } from '../composables/useDesignShared'

type PanelMode = 'design' | 'code'
type SourceKind = 'page' | 'component' | 'theme'
type SaveTarget = SourceKind | 'home'

const kinds: SourceKind[] = ['page', 'component', 'theme']
const labels: Record<SourceKind, string> = { page: 'Page', component: 'Component', theme: 'Theme' }

interface SourceFile {
  path: string
  code: string
  saved: string
}

interface SourceResponse {
  path: string
  content: string
}

interface HomeFileItem {
  label: string
  value: string
}

const route = useRoute()
const toast = useToast()
const { toggle, homeFile } = useCodePanel()

const mode = useCookie<PanelMode>('code-panel-mode', { default: () => 'design' })
const tab = useCookie<SourceKind>('code-panel-tab', { default: () => 'page' })
const files = reactive<Record<SourceKind, SourceFile>>({
  page: { path: '', code: '', saved: '' },
  component: { path: '', code: '', saved: '' },
  theme: { path: '', code: '', saved: '' }
})
const home = reactive<SourceFile>({ path: '', code: '', saved: '' })
const homeFiles = ref<HomeFileItem[]>([])
const loading = ref(false)
const saving = ref(false)
// Pick mode of the Design tab: reset on route change, mode change and unmount
const picking = useState('design-tab-picking', () => false)
const part = ref('base')
const preview = useDesignPreview()
const scroller = useTemplateRef<HTMLElement>('scroller')
const designTarget = useDesignTarget()

// The Design tab's edit log lives here so it survives a Design → Code → Design trip
provideThemeEdit(createThemeEdit({
  code: toRef(files.theme, 'code'),
  saved: () => files.theme.saved,
  route: () => designTarget.value && `/components/${designTarget.value.slug}`,
  onError: message => toast.add({ title: 'Could not apply the change', description: message, color: 'error' })
}))

const isHome = computed(() => route.path === '/')
const active = computed(() => isHome.value ? home : files[tab.value])
const isDirty = (kind: SourceKind) => files[kind].code !== files[kind].saved
const isHomeDirty = () => home.code !== home.saved
const dirty = computed(() => isHome.value ? isHomeDirty() : isDirty(tab.value))
const lang = computed(() => !isHome.value && tab.value === 'theme' ? 'ts' : 'vue')
const label = computed(() => isHome.value ? homeFiles.value.find(item => item.value === homeFile.value)?.label ?? 'Home' : labels[tab.value])

const tabs = computed<TabsItem[]>(() => kinds.map(kind => ({ label: labels[kind], value: kind, disabled: !files[kind].path })))
const modes: TabsItem[] = [{ label: 'Design', value: 'design' }, { label: 'Code', value: 'code' }]
const isModeDirty = (value: PanelMode) => value === 'design' ? !isHome.value && isDirty('theme') : kinds.some(isDirty) || isHomeDirty()

let highlighter: Promise<HighlighterGeneric<any, any>> | undefined
const html = ref('')

function getHighlighter() {
  highlighter ??= createHighlighter({
    langs: ['vue', 'ts'],
    themes: ['github-light', 'github-dark'],
    engine: createJavaScriptRegexEngine()
  })
  return highlighter
}

watch([() => active.value.code, lang], async ([value, language]) => {
  const shiki = await getHighlighter()
  // A trailing space keeps the last empty line as tall as the textarea's
  html.value = shiki.codeToHtml(`${value} `, {
    lang: language,
    themes: { light: 'github-light', dark: 'github-dark' },
    // The playground's dual-theme CSS paints every token with the theme background
    colorReplacements: { 'github-light': { '#fff': 'transparent' }, 'github-dark': { '#24292e': 'transparent' } }
  })
}, { immediate: true })

async function loadFile(kind: SourceKind) {
  try {
    const result = await $fetch<SourceResponse>('/api/source', { query: { route: route.path, kind } })
    Object.assign(files[kind], { path: result.path, code: result.content, saved: result.content })
  } catch {
    Object.assign(files[kind], { path: '', code: '', saved: '' })
  }
}

async function loadHomeFile() {
  const id = homeFile.value
  try {
    const result = await $fetch<SourceResponse>('/api/source', { query: { kind: 'home', file: id } })
    if (homeFile.value === id) {
      Object.assign(home, { path: result.path, code: result.content, saved: result.content })
    }
  } catch {
    Object.assign(home, { path: '', code: '', saved: '' })
  }
}

async function loadHome() {
  loading.value = true
  try {
    if (!homeFiles.value.length) {
      homeFiles.value = await $fetch<HomeFileItem[]>('/api/source-files')
    }
  } catch {
    homeFiles.value = []
  }

  if (homeFiles.value.length && !homeFiles.value.some(item => item.value === homeFile.value)) {
    homeFile.value = homeFiles.value[0]!.value
  }

  await loadHomeFile()
  loading.value = false
}

async function load() {
  if (isHome.value) {
    return loadHome()
  }

  if (!route.path.startsWith('/components/')) {
    return
  }

  loading.value = true
  await Promise.all(kinds.map(loadFile))
  loading.value = false

  if (!files[tab.value].path) {
    tab.value = kinds.find(kind => files[kind].path) ?? 'page'
  }
}

const current = (): SaveTarget => isHome.value ? 'home' : tab.value
const fileOf = (target: SaveTarget) => target === 'home' ? home : files[target]

async function save(target = current()) {
  const file = fileOf(target)
  if (file.code === file.saved || saving.value) {
    return
  }

  const id = homeFile.value
  const body = target === 'home' ? { kind: 'home', file: id } : { route: route.path, kind: target }

  saving.value = true
  const content = file.code
  try {
    await $fetch('/api/source', { method: 'PUT', body: { ...body, content } })
    if (file !== home || homeFile.value === id) {
      file.saved = content
    }
  } catch (error: any) {
    toast.add({ title: 'Could not save the file', description: error?.data?.message ?? error?.message, color: 'error' })
  } finally {
    saving.value = false
  }
}

function revert(target = current()) {
  const file = fileOf(target)
  file.code = file.saved
}

// Switches to Code > Theme and, given a 1-based line, scrolls the editor to it and puts the caret there
async function openInCode(line?: number) {
  mode.value = 'code'
  if (files.theme.path) {
    tab.value = 'theme'
  }

  if (!line || tab.value !== 'theme') {
    return
  }

  await nextTick()
  const textarea = scroller.value?.querySelector('textarea')
  if (!scroller.value || !textarea) {
    return
  }

  const style = getComputedStyle(textarea)
  const lineHeight = Number.parseFloat(style.lineHeight)
  scroller.value.scrollTop = Math.max(0, Number.parseFloat(style.paddingTop) + (line - 1) * lineHeight - scroller.value.clientHeight / 3)

  const offset = files.theme.code.split('\n').slice(0, line - 1).reduce((sum, text) => sum + text.length + 1, 0)
  textarea.focus({ preventScroll: true })
  textarea.setSelectionRange(offset, offset)
}

function onKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key === 's') {
    event.preventDefault()
    save()
    return
  }

  if (event.key === 'Tab' && !event.shiftKey) {
    event.preventDefault()
    const el = event.target as HTMLTextAreaElement
    el.setRangeText('  ', el.selectionStart, el.selectionEnd, 'end')
    active.value.code = el.value
  }
}

// Ctrl S on the Design tab saves the Theme file; the Code tab's editor handles its own
useEventListener('keydown', (event: KeyboardEvent) => {
  if (mode.value === 'design' && !isHome.value && (event.metaKey || event.ctrlKey) && event.key === 's') {
    event.preventDefault()
    save('theme')
  }
})

watch(() => route.path, load, { immediate: true })

let restoring = false

// Picking another home file, here or from a tile, discards the open edits only once confirmed
watch(homeFile, (_, previous) => {
  if (restoring) {
    restoring = false
    return
  }

  if (!isHome.value) {
    return
  }

  if (isHomeDirty() && !window.confirm('Discard unsaved changes?')) {
    restoring = true
    homeFile.value = previous
    return
  }

  loadHomeFile()
})

const removeGuard = useRouter().beforeEach((to, from) => {
  if ((kinds.some(isDirty) || isHomeDirty()) && to.path !== from.path) {
    return window.confirm('Discard unsaved changes?')
  }
})

onBeforeUnmount(removeGuard)

watch([() => route.path, mode], () => {
  picking.value = false
})

onBeforeUnmount(() => {
  picking.value = false
})
</script>

<template>
  <UDashboardPanel id="code" class="lg:min-w-[max(21.25rem,25vw)]" :ui="{ body: 'p-0 sm:p-0 gap-0 sm:gap-0' }">
    <template #header>
      <UDashboardNavbar :ui="{ left: 'min-w-0', right: 'shrink-0' }">
        <template #title>
          <UTabs
            v-model="mode"
            :items="modes"
            :content="false"
            color="neutral"
            variant="link"
            size="sm"
          >
            <template #trailing="{ item }">
              <template v-if="isModeDirty(item.value as PanelMode)">
                <span class="size-1.5 rounded-full bg-warning" aria-hidden="true" />
                <span class="sr-only">Unsaved changes</span>
              </template>
            </template>
          </UTabs>
        </template>

        <template #right>
          <template v-if="mode === 'code'">
            <UButton
              v-if="dirty"
              label="Revert"
              color="neutral"
              variant="ghost"
              size="sm"
              @click="revert()"
            />
            <UButton
              label="Save"
              size="sm"
              :loading="saving"
              :disabled="!dirty"
              @click="save()"
            >
              <template #trailing>
                <UKbd value="meta" size="sm" />
                <UKbd value="s" size="sm" />
              </template>
            </UButton>
          </template>
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Close code panel"
            @click="toggle"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <DesignTab
        v-if="mode === 'design'"
        v-model:picking="picking"
        v-model:part="part"
        v-model:preview="preview"
        :path="isHome ? '' : files.theme.path"
        :saved="files.theme.saved"
        :loading="loading"
        :saving="saving"
        @open-code="openInCode"
        @save="save('theme')"
        @revert="revert('theme')"
      />

      <template v-else>
        <div class="px-4 py-2 border-b border-default">
          <USelectMenu
            v-if="isHome"
            v-model="homeFile"
            :items="homeFiles"
            value-key="value"
            size="sm"
            class="w-full"
            aria-label="Home file"
          />
          <UTabs
            v-else
            v-model="tab"
            :items="tabs"
            :content="false"
            size="sm"
            class="w-full"
          >
            <template #trailing="{ item }">
              <template v-if="isDirty(item.value as SourceKind)">
                <span class="size-1.5 rounded-full bg-warning" aria-hidden="true" />
                <span class="sr-only">Unsaved changes</span>
              </template>
            </template>
          </UTabs>
        </div>

        <div v-if="loading && !active.path" class="flex flex-1 items-center justify-center text-sm text-muted">
          Loading…
        </div>

        <div v-else-if="!active.path" class="flex flex-1 items-center justify-center text-sm text-muted">
          This page has no source file to edit.
        </div>

        <template v-else>
          <div class="px-4 py-2 border-b border-default font-mono text-xs text-muted truncate">
            {{ active.path }}
          </div>

          <div ref="scroller" class="flex-1 overflow-auto bg-default">
            <div class="grid min-w-full w-max font-mono text-xs/5">
              <!-- eslint-disable vue/no-v-html -->
              <div
                aria-hidden="true"
                class="[grid-area:1/1] pointer-events-none [&_pre]:p-4 [&_pre]:bg-transparent! [&_pre]:font-mono"
                v-html="html"
              />
              <!-- eslint-enable vue/no-v-html -->
              <textarea
                :key="isHome ? homeFile : tab"
                v-model="active.code"
                wrap="off"
                spellcheck="false"
                autocapitalize="off"
                autocomplete="off"
                :aria-label="`${label} source code`"
                class="[grid-area:1/1] p-4 resize-none overflow-hidden bg-transparent text-transparent caret-(--ui-text-highlighted) outline-none selection:bg-primary/20 whitespace-pre"
                @keydown="onKeydown"
              />
            </div>
          </div>
        </template>
      </template>

      <PickOverlay
        v-if="mode === 'design' && picking"
        v-model:part="part"
        v-model:preview="preview"
        @close="picking = false"
      />
    </template>
  </UDashboardPanel>
</template>
