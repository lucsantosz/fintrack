<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const navGroups = [
  {
    title: 'Finanças',
    items: [
      { label: 'Visão geral', name: 'dashboard' },
      { label: 'Transações', name: 'transactions' },
      { label: 'Categorias', name: 'categories' },
      { label: 'Relatórios', name: 'reports' },
    ],
  },
  {
    title: 'Conta',
    items: [
      { label: 'Perfil', name: 'profile' },
      { label: 'Configurações', name: 'settings' },
    ],
  },
]

async function logout() {
  auth.logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand"><img src="@/assets/logo.png" alt="FinTrack" class="brand-logo" /></div>

      <nav class="nav">
        <template v-for="group in navGroups" :key="group.title">
          <span class="nav-title">{{ group.title }}</span>
          <RouterLink
            v-for="item in group.items"
            :key="item.name"
            :to="{ name: item.name }"
            class="nav-link"
            :class="{ 'router-link-active': $route.meta.section === item.name }"
          >
            {{ item.label }}
          </RouterLink>
        </template>
      </nav>

      <div class="sidebar-footer">
        <span class="user-name">{{ auth.user?.name }}</span>
        <button type="button" class="btn btn-ghost" @click="logout">Sair</button>
      </div>
    </aside>

    <main class="main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.brand {
  justify-content: center;
}

.brand-logo {
  display: block;
  width: 76px;
  height: auto;
}

@media (max-width: 720px) {
  .brand-logo {
    width: 44px;
  }
}
</style>
