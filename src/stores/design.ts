import { ref } from 'vue'
import { defineStore } from 'pinia'

export type InteractionMode = 'orbit' | 'print'

export const MUG_COLORS = [
  { name: 'Porcelain', value: '#f4f1ea' },
  { name: 'Chalk', value: '#e3e0d8' },
  { name: 'Cobalt', value: '#2b3a8f' },
  { name: 'Ink', value: '#24262b' },
  { name: 'Sage', value: '#9aa894' },
  { name: 'Terracotta', value: '#bf6d4d' },
]

export const useDesignStore = defineStore('design', () => {
  const imageSrc = ref<string | null>(null)
  const imageName = ref('')
  const scale = ref(1)
  const offsetX = ref(0)
  const offsetY = ref(0)
  const mode = ref<InteractionMode>('orbit')
  const mugColor = ref('#f4f1ea')

  function setImage(src: string, name: string) {
    imageSrc.value = src
    imageName.value = name
    scale.value = 1
    offsetX.value = 0
    offsetY.value = 0
    mode.value = 'print'
  }

  function removeImage() {
    imageSrc.value = null
    imageName.value = ''
    scale.value = 1
    offsetX.value = 0
    offsetY.value = 0
    mode.value = 'orbit'
  }

  function resetPlacement() {
    scale.value = 1
    offsetX.value = 0
    offsetY.value = 0
  }

  function setMode(next: InteractionMode) {
    mode.value = next
  }

  return {
    imageSrc,
    imageName,
    scale,
    offsetX,
    offsetY,
    mode,
    mugColor,
    setImage,
    removeImage,
    resetPlacement,
    setMode,
  }
})
