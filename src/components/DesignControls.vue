<script setup lang="ts">
import { ref, watch } from 'vue'
import { MUG_COLORS, useDesignStore } from '@/stores/design'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const design = useDesignStore()
const fileInput = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const email = ref('')
const authBusy = ref(false)
const authMessage = ref('')
const authError = ref('')

function openAuth() {
  authError.value = ''
  authMessage.value = ''
  auth.openModal()
}

watch(
  () => auth.user?.id,
  async (id) => {
    design.notice = ''
    if (id) {
      try {
        await design.refreshList()
      } catch (e) {
        design.notice = e instanceof Error ? e.message : 'Could not load designs.'
      }
    } else {
      design.designs = []
    }
  },
  { immediate: true },
)

watch(
  () => auth.user,
  (user) => {
    if (user) {
      auth.closeModal()
      authMessage.value = ''
      authError.value = ''
      email.value = ''
    }
  },
)

async function signInGoogle() {
  authBusy.value = true
  authError.value = ''
  authMessage.value = ''
  try {
    await auth.signInWithGoogle()
  } catch (e) {
    authError.value = e instanceof Error ? e.message : 'Google sign-in failed.'
    authBusy.value = false
  }
}

async function signInEmail() {
  authBusy.value = true
  authError.value = ''
  authMessage.value = ''
  try {
    await auth.signInWithEmail(email.value.trim())
    authMessage.value = 'Check your email for the sign-in link.'
  } catch (e) {
    authError.value = e instanceof Error ? e.message : 'Email sign-in failed.'
  } finally {
    authBusy.value = false
  }
}

async function saveDesign() {
  authError.value = ''
  try {
    await design.saveCurrent()
  } catch (e) {
    design.notice = e instanceof Error ? e.message : 'Could not save design.'
  }
}

async function loadDesign(record: (typeof design.designs)[number]) {
  try {
    await design.loadDesign(record)
  } catch (e) {
    design.notice = e instanceof Error ? e.message : 'Could not load design.'
  }
}

async function deleteDesign(record: (typeof design.designs)[number]) {
  if (!confirm(`Delete “${record.name}”?`)) return
  try {
    await design.removeDesign(record)
  } catch (e) {
    design.notice = e instanceof Error ? e.message : 'Could not delete design.'
  }
}

function openPicker() {
  fileInput.value?.click()
}

function loadFile(file: File | undefined | null) {
  if (!file || !file.type.startsWith('image/')) return
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      design.setImage(reader.result, file.name, file)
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

    <section id="account-section" class="docket__section">
      <header class="docket__head">
        <span class="eyebrow">04 — Your designs</span>
        <span v-if="auth.user" class="docket__status">synced</span>
      </header>

      <div v-if="!auth.user" class="signed-out">
        <p class="signed-out__copy">Keep this design in your account so you can come back to it later.</p>
        <button class="button button--primary saved__save" type="button" @click="openAuth">
          Sign in to save
        </button>
      </div>

      <div v-else class="saved">
        <label class="field">
          <span class="field__label">Design name</span>
          <input v-model="design.designName" class="field__input" type="text" maxlength="80" />
        </label>

        <div class="saved__actions">
          <button class="button button--primary saved__save" type="button" :disabled="design.saving" @click="saveDesign">
            {{ design.saving ? 'Saving…' : (design.currentId ? 'Update design' : 'Save design') }}
          </button>
          <button class="button button--ghost" type="button" @click="design.startNew()">New</button>
        </div>

        <p v-if="design.notice" class="notice">{{ design.notice }}</p>

        <div class="saved__list-wrap">
          <div class="saved__list-head">
            <span class="field__label">Saved</span>
            <span class="docket__status">{{ design.loadingList ? 'loading' : design.designs.length }}</span>
          </div>

          <p v-if="!design.loadingList && design.designs.length === 0" class="hint">No saved designs yet.</p>

          <ul v-else class="saved__list">
            <li v-for="item in design.designs" :key="item.id" class="saved__item">
              <button class="saved__load" type="button" @click="loadDesign(item)">
                <span class="saved__name">{{ item.name }}</span>
                <span class="saved__meta">{{ new Date(item.updated_at).toLocaleDateString() }}</span>
              </button>
              <button class="saved__delete" type="button" aria-label="Delete design" @click="deleteDesign(item)">
                ×
              </button>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <Teleport to="body">
      <div
        v-if="auth.modalOpen && !auth.user"
        class="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        @click.self="auth.closeModal()"
      >
        <div class="modal__panel">
          <div class="modal__head">
            <div>
              <p class="eyebrow">Account</p>
              <h2 id="auth-title" class="modal__title">Save your design</h2>
              <p class="modal__copy">Sign in to keep your work and pick it up on any device.</p>
            </div>
            <button class="modal__close" type="button" aria-label="Close" @click="auth.closeModal()">×</button>
          </div>

          <button class="button modal__google" type="button" :disabled="authBusy" @click="signInGoogle">
            <svg class="modal__google-mark" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.3-1 2.4-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.5Z"/>
              <path fill="#34A853" d="M12 22c2.7 0 5-0.9 6.7-2.4l-3.4-2.6c-.9.6-2.1 1-3.3 1-2.6 0-4.8-1.8-5.6-4.2H2.9v2.7C4.6 19.8 8 22 12 22Z"/>
              <path fill="#FBBC05" d="M6.4 13.8A6 6 0 0 1 6.1 12c0-.6.1-1.2.3-1.8V7.5H2.9A10 10 0 0 0 2 12c0 1.6.4 3.1 1.1 4.5l3.5-2.7Z"/>
              <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9C16.9 2.9 14.7 2 12 2 8 2 4.6 4.2 2.9 7.5l3.5 2.7c.8-2.4 3-4.2 5.6-4.2Z"/>
            </svg>
            Continue with Google
          </button>

          <div class="auth__divider"><span>or email link</span></div>

          <form class="auth__email" @submit.prevent="signInEmail">
            <label class="field">
              <span class="field__label">Email address</span>
              <input
                id="auth-email"
                v-model="email"
                class="field__input"
                type="email"
                autocomplete="email"
                placeholder="you@example.com"
                required
              />
            </label>
            <button class="button button--ghost modal__submit" type="submit" :disabled="authBusy || !email.trim()">
              {{ authBusy ? 'Sending link…' : 'Email me a sign-in link' }}
            </button>
          </form>

          <p v-if="authMessage" class="notice notice--ok">{{ authMessage }}</p>
          <p v-else class="modal__fine">No password. We'll email you a secure sign-in link.</p>
          <p v-if="authError" class="notice notice--error">{{ authError }}</p>
        </div>
      </div>
    </Teleport>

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

.signed-out__copy {
  margin: 0 0 14px;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ink-soft);
}

.auth__google {
  width: 100%;
}

.modal {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(22, 28, 38, 0.28);
  backdrop-filter: blur(10px);
}

.modal__panel {
  width: min(100%, 440px);
  padding: 28px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fbf9f4;
  box-shadow: 0 24px 80px rgba(22, 28, 38, 0.18);
}

.modal__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}

.modal__title {
  margin: 8px 0 0;
  font-family: var(--font-display);
  font-size: 34px;
  line-height: 1;
  letter-spacing: -0.03em;
  font-weight: 700;
  color: var(--ink);
}

.modal__copy {
  margin: 10px 0 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ink-soft);
  max-width: 300px;
}

.modal__close {
  flex: none;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 3px;
  background: transparent;
  color: var(--ink-soft);
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.modal__google {
  width: 100%;
  justify-content: center;
  gap: 10px;
  padding: 12px 16px;
  border: 1px solid var(--line-strong);
  border-radius: 3px;
  background: #fff;
  color: var(--ink);
}

.modal__google-mark {
  width: 18px;
  height: 18px;
  flex: none;
}

.modal__submit {
  width: 100%;
}

.modal__fine {
  margin-top: 14px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--ink-faint);
}

.auth__divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 14px 0;
  font-size: 10.5px;
  color: var(--ink-faint);
}

.auth__divider::before,
.auth__divider::after {
  content: '';
  flex: 1;
  border-top: 1px solid var(--line);
}

.auth__email,
.saved {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field__label {
  font-size: 11px;
  font-weight: 600;
  color: var(--ink-soft);
}

.field__input {
  width: 100%;
  padding: 10px 11px;
  border: 1px solid var(--line-strong);
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.55);
  font: inherit;
  font-size: 13px;
  color: var(--ink);
}

.saved__actions {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
}

.saved__save {
  width: 100%;
}

.saved__list-wrap {
  margin-top: 4px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}

.saved__list-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}

.saved__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.saved__item {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px;
  align-items: stretch;
}

.saved__load {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: baseline;
  padding: 10px 11px;
  border: 1px solid var(--line);
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.45);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.saved__load:hover {
  border-color: var(--line-strong);
}

.saved__name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.saved__meta {
  flex: none;
  font-size: 10.5px;
  color: var(--ink-faint);
}

.saved__delete {
  width: 34px;
  border: 1px solid var(--line);
  border-radius: 3px;
  background: transparent;
  color: var(--ink-soft);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.notice {
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--ink-soft);
}

.notice--ok {
  color: var(--signal);
}

.notice--error {
  color: #a23a2f;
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
