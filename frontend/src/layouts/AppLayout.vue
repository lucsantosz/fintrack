<script setup lang="ts">
import { OhVueIcon, addIcons } from 'oh-vue-icons'
import { BiPersonCircle, ViFileTypeConfig } from 'oh-vue-icons/icons'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

addIcons(BiPersonCircle, ViFileTypeConfig)

const accountItems = [
  { label: 'Perfil', name: 'profile', icon: 'bi-person-circle' },
  { label: 'Configurações', name: 'settings', icon: 'vi-file-type-config' },
]

const navGroups = [
  {
    title: 'Finanças',
    items: [
      { label: 'Visão geral', name: 'dashboard' },
      { label: 'Transações', name: 'transactions' },
      { label: 'Categorias', name: 'categories' },
      { label: 'Mês a mês', name: 'reports' },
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
        <div class="user-row">
          <span class="user-name">{{ auth.user?.name }}</span>
          <div class="account">
            <RouterLink
              v-for="item in accountItems"
              :key="item.name"
              :to="{ name: item.name }"
              class="account-link"
              :aria-label="item.label"
              :title="item.label"
            >
              <OhVueIcon :name="item.icon" aria-hidden="true" />
            </RouterLink>
          </div>
        </div>
        <button type="button" class="btn btn-ghost" @click="logout">Sair</button>
      </div>
    </aside>

    <main class="main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.user-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-width: 0;
}

.user-row .user-name {
  min-width: 0;
}

.account {
  display: flex;
  flex-shrink: 0;
  gap: 10px;
}

.account-link {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  color: var(--sidebar-text);
  border-radius: 50%;
}

/* Tamanho em pixels inteiros para o desenho sair mais nítido */
.account-link :deep(svg) {
  width: 24px;
  height: 24px;
  shape-rendering: geometricPrecision;
}

/* A engrenagem tem cores fixas; assim ela acompanha a cor do outro ícone */
.account-link :deep(path) {
  fill: currentColor;
}

.account-link:hover {
  color: #fff;
}

.account-link.router-link-active {
  color: var(--accent);
}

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
