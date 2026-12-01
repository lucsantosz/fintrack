<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <header class="page-header">
    <h1>Dashboard</h1>
    <p class="muted">Seu resumo financeiro aparece aqui.</p>
  </header>

  <section class="card">
    <h2>Conectado</h2>
    <p>
      Você está logado como <strong>{{ auth.user?.name }}</strong> ({{ auth.user?.email }}).
    </p>
    <p class="muted">Os indicadores e os gráficos entram nas próximas etapas.</p>
  </section>
</template>
