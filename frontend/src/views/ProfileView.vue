<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <header class="page-header">
    <h1>Perfil</h1>
    <p class="muted">Dados da sua conta.</p>
  </header>

  <section class="card">
    <h2>Informações pessoais</h2>
    <dl class="details">
      <div>
        <dt>Nome</dt>
        <dd>{{ auth.user?.name }}</dd>
      </div>
      <div>
        <dt>E-mail</dt>
        <dd>{{ auth.user?.email }}</dd>
      </div>
    </dl>
  </section>
</template>
