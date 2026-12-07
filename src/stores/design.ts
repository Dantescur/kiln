import { ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '@/utils/supabase'
import { useAuthStore } from '@/stores/auth'

export type InteractionMode = 'orbit' | 'print'

export interface DesignRecord {
  id: string
  name: string
  image_path: string | null
  mug_color: string
  scale: number
  offset_x: number
  offset_y: number
  updated_at: string
}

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
  const imageFile = ref<File | null>(null)
  const imagePath = ref<string | null>(null)
  const imageObjectUrl = ref<string | null>(null)
  const scale = ref(1)
  const offsetX = ref(0)
  const offsetY = ref(0)
  const mode = ref<InteractionMode>('orbit')
  const mugColor = ref('#f4f1ea')

  const currentId = ref<string | null>(null)
  const designName = ref('Untitled')
  const designs = ref<DesignRecord[]>([])
  const loadingList = ref(false)
  const saving = ref(false)
  const notice = ref('')

  function setImageSrc(next: string | null, objectUrl = false) {
    if (imageObjectUrl.value && imageObjectUrl.value !== next) {
      URL.revokeObjectURL(imageObjectUrl.value)
      imageObjectUrl.value = null
    }
    imageSrc.value = next
    imageObjectUrl.value = objectUrl && next ? next : null
  }

  function clearNotice() {
    notice.value = ''
  }

  function setImage(src: string, name: string, file: File | null = null) {
    setImageSrc(src)
    imageName.value = name
    imageFile.value = file
    imagePath.value = null
    scale.value = 1
    offsetX.value = 0
    offsetY.value = 0
    mode.value = 'print'
  }

  function removeImage() {
    setImageSrc(null)
    imageName.value = ''
    imageFile.value = null
    imagePath.value = null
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

  function applyRecord(record: DesignRecord) {
    currentId.value = record.id
    designName.value = record.name
    imagePath.value = record.image_path
    imageFile.value = null
    imageName.value = record.image_path ? record.image_path.split('/').pop() ?? 'Artwork' : ''
    mugColor.value = record.mug_color
    scale.value = record.scale
    offsetX.value = record.offset_x
    offsetY.value = record.offset_y
    mode.value = record.image_path ? 'print' : 'orbit'
  }

  async function refreshList() {
    const auth = useAuthStore()
    if (!auth.user) {
      designs.value = []
      return
    }

    loadingList.value = true
    const { data, error } = await supabase
      .from('designs')
      .select('id,name,image_path,mug_color,scale,offset_x,offset_y,updated_at')
      .order('updated_at', { ascending: false })

    loadingList.value = false
    if (error) throw error
    designs.value = (data ?? []) as DesignRecord[]
  }

  async function saveCurrent() {
    const auth = useAuthStore()
    if (!auth.user) throw new Error('Sign in to save designs.')

    saving.value = true
    try {
      let nextImagePath = imagePath.value

      if (imageFile.value) {
        const ext = imageFile.value.name.includes('.')
          ? imageFile.value.name.split('.').pop()?.toLowerCase() || 'png'
          : 'png'
        nextImagePath = `${auth.user.id}/${crypto.randomUUID()}.${ext}`

        const { error: uploadError } = await supabase.storage
          .from('artwork')
          .upload(nextImagePath, imageFile.value, { upsert: false })
        if (uploadError) throw uploadError
      }

      const payload = {
        user_id: auth.user.id,
        name: designName.value.trim() || 'Untitled',
        image_path: nextImagePath,
        mug_color: mugColor.value,
        scale: scale.value,
        offset_x: offsetX.value,
        offset_y: offsetY.value,
        updated_at: new Date().toISOString(),
      }

      if (currentId.value) {
        const { data, error } = await supabase
          .from('designs')
          .update(payload)
          .eq('id', currentId.value)
          .select('id,name,image_path,mug_color,scale,offset_x,offset_y,updated_at')
          .single()
        if (error) throw error
        applyRecord(data as DesignRecord)
      } else {
        const { data, error } = await supabase
          .from('designs')
          .insert(payload)
          .select('id,name,image_path,mug_color,scale,offset_x,offset_y,updated_at')
          .single()
        if (error) throw error
        applyRecord(data as DesignRecord)
      }

      imageFile.value = null
      await refreshList()
      notice.value = 'Design saved.'
    } finally {
      saving.value = false
    }
  }

  async function loadDesign(record: DesignRecord) {
    applyRecord(record)
    setImageSrc(null)

    if (record.image_path) {
      const { data, error } = await supabase.storage.from('artwork').download(record.image_path)
      if (error) throw error
      setImageSrc(URL.createObjectURL(data), true)
    }

    notice.value = `Loaded “${record.name}”.`
  }

  async function removeDesign(record: DesignRecord) {
    const { error } = await supabase.from('designs').delete().eq('id', record.id)
    if (error) throw error

    if (record.image_path) {
      await supabase.storage.from('artwork').remove([record.image_path])
    }

    if (currentId.value === record.id) {
      currentId.value = null
      designName.value = 'Untitled'
    }

    await refreshList()
    notice.value = `Deleted “${record.name}”.`
  }

  function startNew() {
    currentId.value = null
    designName.value = 'Untitled'
    removeImage()
    mugColor.value = '#f4f1ea'
    notice.value = ''
  }

  return {
    imageSrc,
    imageName,
    imageFile,
    imagePath,
    scale,
    offsetX,
    offsetY,
    mode,
    mugColor,
    currentId,
    designName,
    designs,
    loadingList,
    saving,
    notice,
    clearNotice,
    setImage,
    removeImage,
    resetPlacement,
    setMode,
    refreshList,
    saveCurrent,
    loadDesign,
    removeDesign,
    startNew,
  }
})
