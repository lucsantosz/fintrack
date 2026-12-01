import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { http } from '@/services/http'
import { clearToken, readToken, saveToken } from '@/services/token'
import type { AuthResponse, RegisterPayload, User } from '@/types/api'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(readToken())
  const user = ref<User | null>(null)
  const isAuthenticated = computed(() => !!token.value)

  function setSession(data: AuthResponse) {
    token.value = data.token
    user.value = data.user
    saveToken(data.token)
  }

  async function login(email: string, password: string) {
    const { data } = await http.post<AuthResponse>('/auth/login', { email, password })
    setSession(data)
  }

  async function register(payload: RegisterPayload) {
    const { data } = await http.post<AuthResponse>('/auth/register', payload)
    setSession(data)
  }

  async function fetchMe() {
    if (!token.value) return

    try {
      const { data } = await http.get<{ user: User }>('/auth/me')
      user.value = data.user
    } catch {
      // mantém a sessão: se o token venceu, o interceptor trata o 401
    }
  }

  function logout() {
    token.value = null
    user.value = null
    clearToken()
  }

  return { token, user, isAuthenticated, login, register, fetchMe, logout }
})
