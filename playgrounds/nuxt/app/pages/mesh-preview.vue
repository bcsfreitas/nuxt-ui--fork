<script setup lang="ts">
const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const

// Endless Studios palette (apps/studio-new main.css), scoped to this page so the rest of the playground keeps its theme
const studioColors = {
  '--ui-primary': '#ff6900',
  '--ui-secondary': '#6556f0',
  '--ui-success': '#55852e',
  '--ui-info': '#0084d1',
  '--ui-warning': '#e07100',
  '--ui-error': '#de1b41',
  '--ui-color-neutral-700': '#314158'
}

const spreads = [{ label: 'close hues', value: 20 }, { label: 'mid hues', value: 45 }, { label: 'far hues', value: 80 }]
const strengths = [{ label: 'soft', value: 0.45 }, { label: 'strong', value: 0.95 }]
const motions = [{ label: 'calm', travel: 0.35, duration: '10s' }, { label: 'lively', travel: 1, duration: '4s' }]

const versions = spreads.flatMap(spread => strengths.flatMap(strength => motions.map(motion => ({
  name: `${spread.label} · ${strength.label} · ${motion.label}`,
  style: {
    '--ui-mesh-spread': String(spread.value),
    '--ui-mesh-strength': String(strength.value),
    '--ui-mesh-travel': String(motion.travel),
    '--ui-mesh-duration': motion.duration
  }
}))))

const animateAll = ref(false)
</script>

<template>
  <div class="flex flex-col gap-3 p-10" :style="studioColors">
    <USwitch v-model="animateAll" label="Animate all (as if hovered)" class="mb-4" />
    <div class="grid grid-cols-[14rem_repeat(7,minmax(0,1fr))] gap-3 text-xs text-muted">
      <span />
      <span v-for="c in colors" :key="c">{{ c }}</span>
    </div>
    <div v-for="(v, i) in versions" :key="v.name" class="grid grid-cols-[14rem_repeat(7,minmax(0,1fr))] items-center gap-3" :style="v.style">
      <span class="text-sm text-muted">{{ i + 1 }}. {{ v.name }}</span>
      <div v-for="c in colors" :key="c">
        <UButton variant="drift" :color="c" label="Ask AI" :style="animateAll ? { animationPlayState: 'running' } : undefined" />
      </div>
    </div>
  </div>
</template>
