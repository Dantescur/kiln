<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { MugViewer } from '@/three/MugViewer'
import { useDesignStore } from '@/stores/design'

const design = useDesignStore()
const host = ref<HTMLDivElement | null>(null)
const loading = ref(true)
let viewer: MugViewer | null = null

onMounted(() => {
  if (!host.value) return

  viewer = new MugViewer(host.value, {
    onOffsetChange: (x, y) => {
      design.offsetX = x
      design.offsetY = y
    },
    onReady: () => {
      loading.value = false
    },
  })

  if (design.imageSrc) viewer.setImage(design.imageSrc)
  viewer.setScale(design.scale)
  viewer.setOffset(design.offsetX, design.offsetY)
  viewer.setMode(design.mode)
  viewer.setMugColor(design.mugColor)
})

watch(
  () => design.imageSrc,
  (src) => {
    if (!viewer) return
    if (src) viewer.setImage(src)
    else viewer.removeImage()
  },
)

watch(
  () => design.scale,
  (value) => viewer?.setScale(value),
)

watch(
  () => design.offsetX,
  (value) => viewer?.setOffset(value, design.offsetY),
)

watch(
  () => design.offsetY,
  (value) => viewer?.setOffset(design.offsetX, value),
)

watch(
  () => design.mode,
  (value) => viewer?.setMode(value),
)

watch(
  () => design.mugColor,
  (value) => viewer?.setMugColor(value),
)

function exportPng(): string {
  return viewer?.exportPng() ?? ''
}

function resetView() {
  viewer?.resetView()
}

defineExpose({ exportPng, resetView })

onBeforeUnmount(() => {
  viewer?.dispose()
  viewer = null
})
</script>

<template>
  <div ref="host" class="mug-stage__canvas" />
  <div v-if="loading" class="mug-loading" role="status">
    <span class="mug-loading__dot" />
    Loading mug
  </div>
</template>

<style scoped>
.mug-stage__canvas {
  position: absolute;
  inset: 0;
}

.mug-stage__canvas :deep(canvas) {
  display: block;
  touch-action: none;
}

.mug-loading {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 8px 15px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: rgba(245, 243, 237, 0.85);
  transform: translate(-50%, -50%);
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-soft);
  backdrop-filter: blur(4px);
}

.mug-loading__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--cobalt);
  animation: mug-pulse 1.1s ease-in-out infinite;
}

@keyframes mug-pulse {
  0%,
  100% {
    opacity: 0.3;
    transform: scale(0.8);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
