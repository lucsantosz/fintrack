<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessages } from '@/services/errors'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const errors = ref<string[]>([])
const loading = ref(false)

function safeRedirect(): string {
  const target = route.query.redirect
  return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')
    ? target
    : '/'
}

async function submit() {
  errors.value = []

  if (!email.value.trim() || !password.value) {
    errors.value = ['Informe o e-mail e a senha.']
    return
  }

  loading.value = true

  try {
    await auth.login(email.value.trim(), password.value)
    await router.push(safeRedirect())
  } catch (error) {
    errors.value = getErrorMessages(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="auth-page">
    <form class="auth-card" novalidate @submit.prevent="submit">
      <h1>Entrar no FinTrack</h1>
      <p class="muted">Acesse sua conta para ver suas finanças.</p>

      <label class="field">
        <span>E-mail</span>
        <input v-model="email" type="email" autocomplete="email" />
      </label>

      <label class="field">
        <span>Senha</span>
        <input v-model="password" type="password" autocomplete="current-password" />
      </label>

      <ul v-if="errors.length" class="errors" role="alert">
        <li v-for="message in errors" :key="message">{{ message }}</li>
      </ul>

      <button class="btn btn-primary" type="submit" :disabled="loading">
        {{ loading ? 'Entrando...' : 'Entrar' }}
      </button>

      <p class="auth-switch">
        Ainda não tem conta? <RouterLink :to="{ name: 'register' }">Cadastre-se</RouterLink>
      </p>
    </form>
  </main>
</template>
