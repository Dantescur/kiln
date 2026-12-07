import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/utils/supabase'

export const useAuthStore = defineStore('auth', () => {
  const session = ref<Session | null>(null)
  const user = computed<User | null>(() => session.value?.user ?? null)
  const ready = ref(false)
  const modalOpen = ref(false)

  let started = false

  async function init() {
    if (started) return
    started = true

    const { data } = await supabase.auth.getSession()
    session.value = data.session
    ready.value = true

    supabase.auth.onAuthStateChange((_event, nextSession) => {
      session.value = nextSession
    })
  }

  async function signInWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) throw error
  }

  async function signInWithEmail(email: string) {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) throw error
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  function openModal() {
    modalOpen.value = true
  }

  function closeModal() {
    modalOpen.value = false
  }

  return {
    session,
    user,
    ready,
    modalOpen,
    init,
    signInWithGoogle,
    signInWithEmail,
    signOut,
    openModal,
    closeModal,
  }
})
