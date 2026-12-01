<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessages } from '@/services/errors'

const auth = useAuthStore()
const router = useRouter()

const name = ref('')
const email = ref('')
const password = ref('')
const passwordConfirmation = ref('')
const errors = ref<string[]>([])
const loading = ref(false)

function validate(): string[] {
  const problems: string[] = []

  if (!name.value.trim()) problems.push('Informe o seu nome.')
  if (!email.value.includes('@')) problems.push('Informe um e-mail válido.')
  if (password.value.length < 8) problems.push('A senha precisa ter no mínimo 8 caracteres.')
  if (password.value !== passwordConfirmation.value) problems.push('As senhas não conferem.')

  return problems
}

async function submit() {
  errors.value = validate()
  if (errors.value.length > 0) return

  loading.value = true

  try {
    await auth.register({
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value,
      password_confirmation: passwordConfirmation.value,
    })
    await router.push({ name: 'dashboard' })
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
      <h1>Criar conta</h1>
      <p class="muted">Leva menos de um minuto.</p>

      <label class="field">
        <span>Nome</span>
        <input v-model="name" type="text" autocomplete="name" />
      </label>

      <label class="field">
        <span>E-mail</span>
        <input v-model="email" type="email" autocomplete="email" />
      </label>

      <label class="field">
        <span>Senha</span>
        <input v-model="password" type="password" autocomplete="new-password" />
      </label>

      <label class="field">
        <span>Confirmar senha</span>
        <input v-model="passwordConfirmation" type="password" autocomplete="new-password" />
      </label>

      <ul v-if="errors.length" class="errors" role="alert">
        <li v-for="message in errors" :key="message">{{ message }}</li>
      </ul>

      <button class="btn btn-primary" type="submit" :disabled="loading">
        {{ loading ? 'Criando...' : 'Criar conta' }}
      </button>

      <p class="auth-switch">
        Já tem conta? <RouterLink :to="{ name: 'login' }">Entrar</RouterLink>
      </p>
    </form>
  </main>
</template>
