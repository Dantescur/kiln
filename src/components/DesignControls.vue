<script setup lang="ts">
import { ref } from 'vue'
import { MUG_COLORS, useDesignStore } from '@/stores/design'

const design = useDesignStore()
const fileInput = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)

function openPicker() {
  fileInput.value?.click()
}

function loadFile(file: File | undefined | null) {
  if (!file || !file.type.startsWith('image/')) return
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      design.setImage(reader.result, file.name)
    }
  }
  reader.readAsDataURL(file)
}

function onFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  loadFile(target.files?.[0])
  target.value = ''
}

function onDrop(event: DragEvent) {
  isDragging.value = false
  loadFile(event.dataTransfer?.files?.[0])
}
</script>

<template>
  <aside class="docket">
    <section class="docket__section">
      <header class="docket__head">
        <span class="eyebrow">01 — Artwork</span>
        <span v-if="design.imageSrc" class="docket__status">loaded</span>
      </header>

      <input
        ref="fileInput"
        class="visually-hidden"
        type="file"
        accept="image/*"
        @change="onFileChange"
      />

      <div
        v-if="!design.imageSrc"
        class="dropzone"
        :class="{ 'dropzone--active': isDragging }"
        role="button"
        tabindex="0"
        @click="openPicker"
        @keydown.enter="openPicker"
        @keydown.space.prevent="openPicker"
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="onDrop"
      >
        <span class="dropzone__mark" aria-hidden="true">+</span>
        <p class="dropzone__title">Drop artwork here</p>
        <p class="dropzone__hint">PNG, JPG or SVG — transparent PNG works best</p>
      </div>

      <div v-else class="artwork">
        <div class="artwork__thumb">
          <img :src="design.imageSrc" alt="" />
        </div>
        <div class="artwork__meta">
          <p class="artwork__name">{{ design.imageName || 'Artwork' }}</p>
          <div class="artwork__actions">
            <button class="link" type="button" @click="openPicker">Replace</button>
            <button class="link link--danger" type="button" @click="design.removeImage()">
              Remove
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="docket__section">
      <header class="docket__head">
        <span class="eyebrow">02 — Placement</span>
      </header>

      <div class="segmented" role="group" aria-label="Interaction mode">
        <button
          type="button"
          class="segmented__item"
          :class="{ 'segmented__item--on': design.mode === 'orbit' }"
          :aria-pressed="design.mode === 'orbit'"
          @click="design.setMode('orbit')"
        >
          Rotate mug
        </button>
        <button
          type="button"
          class="segmented__item"
          :class="{ 'segmented__item--on': design.mode === 'print' }"
          :aria-pressed="design.mode === 'print'"
          :disabled="!design.imageSrc"
          @click="design.setMode('print')"
        >
          Move print
        </button>
      </div>

      <p class="hint">
        {{
          design.mode === 'print'
            ? 'Drag on the mug to reposition the artwork.'
            : 'Drag to orbit. Switch to “Move print” to place the artwork.'
        }}
      </p>

      <label class="slider">
        <span class="slider__label">
          <span>Scale</span>
          <span class="slider__value">{{ Math.round(design.scale * 100) }}%</span>
        </span>
        <input
          v-model.number="design.scale"
          type="range"
          min="0.2"
          max="3"
          step="0.01"
          :disabled="!design.imageSrc"
        />
      </label>

      <div class="row">
        <button
          class="button button--ghost"
          type="button"
          :disabled="!design.imageSrc"
          @click="design.resetPlacement()"
        >
          Reset placement
        </button>
      </div>
    </section>

    <section class="docket__section">
      <header class="docket__head">
        <span class="eyebrow">03 — Glaze</span>
        <span class="docket__status">{{ MUG_COLORS.find((c) => c.value === design.mugColor)?.name }}</span>
      </header>

      <div class="swatches">
        <button
          v-for="color in MUG_COLORS"
          :key="color.value"
          type="button"
          class="swatch"
          :class="{ 'swatch--on': design.mugColor === color.value }"
          :style="{ '--swatch': color.value }"
          :title="color.name"
          :aria-label="color.name"
          :aria-pressed="design.mugColor === color.value"
          @click="design.mugColor = color.value"
        >
          <span class="swatch__dot" />
        </button>
      </div>
    </section>

    <footer class="docket__credit">
      <span>Mug model “Plain Mug” by LightSwitch</span>
      <a
        href="https://sketchfab.com/3d-models/plain-mug-19c8fe5702b544d0a1409d3dac1cf90e"
        target="_blank"
        rel="noopener noreferrer"
      >
        CC BY 4.0
      </a>
    </footer>
  </aside>
</template>

<style scoped>
.docket {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.docket__section {
  padding: 22px 24px;
  border-bottom: 1px solid var(--line);
}

.docket__section:last-child {
  border-bottom: 0;
}

.docket__credit {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  padding: 18px 24px 24px;
  font-size: 10.5px;
  line-height: 1.4;
  color: var(--ink-faint);
}

.docket__credit a {
  color: var(--ink-soft);
  text-underline-offset: 2px;
}

.docket__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.docket__status {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-faint);
}

.eyebrow {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--ink-soft);
}

.dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 26px 18px;
  border: 1px dashed var(--line-strong);
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.35);
  cursor: pointer;
  text-align: center;
  transition: border-color 160ms ease, background 160ms ease;
}

.dropzone:hover,
.dropzone:focus-visible,
.dropzone--active {
  border-color: var(--cobalt);
  background: rgba(39, 71, 184, 0.05);
  outline: none;
}

.dropzone__mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  margin-bottom: 6px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  font-size: 20px;
  line-height: 1;
  color: var(--cobalt);
}

.dropzone__title {
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
}

.dropzone__hint {
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--ink-faint);
  max-width: 220px;
}

.artwork {
  display: flex;
  align-items: center;
  gap: 14px;
}

.artwork__thumb {
  width: 62px;
  height: 62px;
  flex: none;
  border: 1px solid var(--line);
  border-radius: 3px;
  background:
    linear-gradient(45deg, #eceae3 25%, transparent 25%),
    linear-gradient(-45deg, #eceae3 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #eceae3 75%),
    linear-gradient(-45deg, transparent 75%, #eceae3 75%);
  background-size: 12px 12px;
  background-position: 0 0, 0 6px, 6px -6px, -6px 0;
  overflow: hidden;
}

.artwork__thumb img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.artwork__meta {
  min-width: 0;
}

.artwork__name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.artwork__actions {
  display: flex;
  gap: 14px;
  margin-top: 6px;
}

.link {
  padding: 0;
  border: 0;
  background: none;
  font-size: 12px;
  color: var(--cobalt);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.link--danger {
  color: var(--ink-soft);
}

.segmented {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
  border: 1px solid var(--line-strong);
  border-radius: 3px;
  overflow: hidden;
}

.segmented__item {
  padding: 9px 8px;
  border: 0;
  background: transparent;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-soft);
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease;
}

.segmented__item + .segmented__item {
  border-left: 1px solid var(--line-strong);
}

.segmented__item--on {
  background: var(--ink);
  color: var(--porcelain);
}

.segmented__item:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.hint {
  margin-top: 10px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--ink-faint);
}

.slider {
  display: block;
  margin-top: 18px;
}

.slider__label {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-soft);
  margin-bottom: 8px;
}

.slider__value {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--ink);
}

input[type='range'] {
  width: 100%;
  accent-color: var(--cobalt);
  cursor: pointer;
}

input[type='range']:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.row {
  margin-top: 16px;
}

.button--ghost {
  width: 100%;
  padding: 9px 14px;
  border: 1px solid var(--line-strong);
  border-radius: 3px;
  background: transparent;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}

.button--ghost:hover:not(:disabled) {
  background: rgba(0, 0, 0, 0.03);
  border-color: var(--ink-soft);
}

.button--ghost:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.swatches {
  display: flex;
  gap: 10px;
}

.swatch {
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  border-radius: 50%;
}

.swatch__dot {
  display: block;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--swatch);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
  transition: transform 140ms ease;
}

.swatch--on .swatch__dot {
  box-shadow:
    0 0 0 2px var(--card),
    0 0 0 3.5px var(--cobalt);
}

.swatch:hover .swatch__dot {
  transform: scale(1.08);
}

.swatch:focus-visible {
  outline: 2px solid var(--cobalt);
  outline-offset: 3px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
