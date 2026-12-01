<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const navItems = [{ label: 'Dashboard', to: { name: 'dashboard' } }]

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
        <RouterLink v-for="item in navItems" :key="item.label" :to="item.to" class="nav-link">
          {{ item.label }}
        </RouterLink>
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
