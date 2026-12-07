<script setup lang="ts">
import { onMounted, ref } from 'vue'
import MugCanvas from '@/components/MugCanvas.vue'
import DesignControls from '@/components/DesignControls.vue'
import { useAuthStore } from '@/stores/auth'
import { useDesignStore } from '@/stores/design'

const auth = useAuthStore()
const design = useDesignStore()
const viewerRef = ref<InstanceType<typeof MugCanvas> | null>(null)

onMounted(() => {
  void auth.init()
})

function goToSignIn() {
  auth.openModal()
}

function exportPng() {
  const url = viewerRef.value?.exportPng()
  if (!url) return
  const link = document.createElement('a')
  link.href = url
  link.download = `mug-design-${new Date().toISOString().slice(0, 10)}.png`
  link.click()
}
</script>

<template>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <span class="brand__word">KILN</span>
        <span class="brand__tag">Custom ceramic studio</span>
      </div>

      <div class="topbar__actions">
        <span class="live">
          <span class="live__dot" aria-hidden="true" />
          Live preview
        </span>
        <button class="button button--primary" type="button" @click="exportPng">
          Export PNG
        </button>

        <div class="account">
          <span v-if="auth.user" class="account__email" :title="auth.user.email ?? ''">
            {{ auth.user.email }}
          </span>
          <button
            v-if="auth.user"
            class="button button--ghost-top"
            type="button"
            @click="auth.signOut()"
          >
            Sign out
          </button>
          <button
            v-else
            class="button button--ghost-top"
            type="button"
            :disabled="!auth.ready"
            @click="goToSignIn"
          >
            {{ auth.ready ? 'Sign in' : 'Loading…' }}
          </button>
        </div>
      </div>
    </header>

    <main class="workspace">
      <section class="stage" aria-label="Mug preview">
        <div class="stage__meta stage__meta--left">
          <span>View 01</span>
          <span>Preview</span>
        </div>
        <div class="stage__meta stage__meta--right">
          <span>Ø 82 mm</span>
          <span>Gloss glaze</span>
        </div>

        <div class="stage__guides" aria-hidden="true">
          <i class="corner corner--tl" />
          <i class="corner corner--tr" />
          <i class="corner corner--bl" />
          <i class="corner corner--br" />
        </div>

        <MugCanvas ref="viewerRef" />
        <button class="stage__reset" type="button" @click="viewerRef?.resetView()">
          Reset view
        </button>

        <div
          v-if="!design.imageSrc"
          class="stage__empty"
          aria-hidden="true"
        >
          <span class="stage__empty-dot" />
          Add artwork to see it on the mug
        </div>

        <footer class="stage__caption">
          <span class="stage__caption-key">Print zone</span>
          <span class="stage__caption-val">215 × 90 mm</span>
          <span class="stage__caption-key">Wrap</span>
          <span class="stage__caption-val">Cylindrical</span>
        </footer>
      </section>

      <DesignControls class="sidebar" />
    </main>
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 18px 28px;
  border-bottom: 1px solid var(--line);
  background: rgba(245, 243, 237, 0.7);
  backdrop-filter: blur(8px);
}

.brand {
  display: flex;
  align-items: baseline;
  gap: 14px;
}

.brand__word {
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1;
  color: var(--ink);
}

.brand__tag {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-faint);
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: 22px;
}

.live {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-soft);
}

.live__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--signal);
  box-shadow: 0 0 0 3px rgba(31, 122, 92, 0.16);
}

.account {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding-left: 18px;
  border-left: 1px solid var(--line);
}

.account__email {
  max-width: 180px;
  font-size: 12px;
  color: var(--ink-soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.button--ghost-top {
  padding: 9px 14px;
  border: 1px solid var(--line-strong);
  border-radius: 3px;
  background: transparent;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
  cursor: pointer;
}

.workspace {
  flex: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 352px;
  min-height: 0;
}

.stage {
  position: relative;
  overflow: hidden;
  margin: 20px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background:
    radial-gradient(120% 90% at 50% 42%, #fbfaf6 0%, #f0ede4 55%, #e6e2d6 100%);
}

.stage::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(46% 42% at 50% 46%, rgba(39, 71, 184, 0.08), transparent 70%);
  pointer-events: none;
}

.stage__meta {
  position: absolute;
  top: 16px;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-faint);
  pointer-events: none;
}

.stage__meta--left {
  left: 56px;
}

.stage__meta--right {
  right: 56px;
  text-align: right;
}

.stage__guides {
  position: absolute;
  inset: 26px;
  z-index: 2;
  pointer-events: none;
}

.corner {
  position: absolute;
  width: 16px;
  height: 16px;
  border: 0 solid var(--line-strong);
}

.corner--tl {
  top: 0;
  left: 0;
  border-top-width: 1px;
  border-left-width: 1px;
}

.corner--tr {
  top: 0;
  right: 0;
  border-top-width: 1px;
  border-right-width: 1px;
}

.corner--bl {
  bottom: 0;
  left: 0;
  border-bottom-width: 1px;
  border-left-width: 1px;
}

.corner--br {
  bottom: 0;
  right: 0;
  border-bottom-width: 1px;
  border-right-width: 1px;
}

.stage__reset {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 3;
  padding: 5px 12px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: rgba(245, 243, 237, 0.72);
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-soft);
  cursor: pointer;
  backdrop-filter: blur(4px);
  transition: color 140ms ease, border-color 140ms ease;
}

.stage__reset:hover {
  color: var(--ink);
  border-color: var(--ink-soft);
}

.stage__empty {
  position: absolute;
  left: 50%;
  bottom: 78px;
  transform: translateX(-50%);
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 8px 15px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: rgba(245, 243, 237, 0.8);
  font-size: 12px;
  color: var(--ink-soft);
  white-space: nowrap;
  backdrop-filter: blur(4px);
}

.stage__empty-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--cobalt);
}

.stage__caption {
  position: absolute;
  left: 50%;
  bottom: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 18px;
  border-top: 1px solid var(--line);
  border-right: 1px solid var(--line);
  border-left: 1px solid var(--line);
  border-radius: 4px 4px 0 0;
  background: var(--card);
  transform: translateX(-50%);
  white-space: nowrap;
}

.stage__caption-key {
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-faint);
}

.stage__caption-val {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--ink);
}

.stage__caption-key:not(:first-child) {
  margin-left: 12px;
  padding-left: 14px;
  border-left: 1px solid var(--line);
}

.sidebar {
  border-left: 1px solid var(--line);
  background: var(--card);
  overflow-y: auto;
}

@media (max-width: 900px) {
  .workspace {
    grid-template-columns: 1fr;
  }

  .stage {
    margin: 14px 14px 0;
    min-height: 58vh;
  }

  .sidebar {
    border-left: 0;
    border-top: 1px solid var(--line);
  }

  .brand__tag {
    display: none;
  }

  .topbar {
    padding: 14px 18px;
  }
}

@media (max-width: 560px) {
  .live {
    display: none;
  }

  .stage__meta--left {
    left: 52px;
  }

  .stage__meta--right {
    right: 52px;
  }

  .stage__caption {
    gap: 7px;
    padding: 8px 12px;
  }

  .stage__caption-key:not(:first-child) {
    margin-left: 4px;
    padding-left: 8px;
  }
}
</style>
