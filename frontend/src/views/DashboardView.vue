<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import TotalCards from '@/components/TotalCards.vue'
import { fetchAllTransactions } from '@/services/transactions'
import { getErrorMessages } from '@/services/errors'
import { sumTotals } from '@/services/summary'
import { today } from '@/services/date'
import type { Transaction } from '@/types/api'

const transactions = ref<Transaction[]>([])
const loading = ref(true)
const errors = ref<string[]>([])

const overall = computed(() => sumTotals(transactions.value))
const currentMonth = computed(() =>
  sumTotals(transactions.value.filter((t) => t.occurred_on.startsWith(today().slice(0, 7)))),
)

async function load() {
  loading.value = true
  errors.value = []

  try {
    transactions.value = await fetchAllTransactions()
  } catch (error) {
    errors.value = getErrorMessages(error)
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <header class="page-header">
    <h1>Visão geral</h1>
    <p class="muted">Resumo das suas finanças.</p>
  </header>

  <p v-if="loading" class="muted">Carregando...</p>

  <section v-else-if="errors.length" class="card">
    <ul class="errors" role="alert">
      <li v-for="message in errors" :key="message">{{ message }}</li>
    </ul>
    <button type="button" class="btn" @click="load">Tentar novamente</button>
  </section>

  <div v-else class="blocks">
    <section>
      <h2>Geral</h2>
      <p class="muted">Tudo o que entrou e saiu, somando todos os meses registrados.</p>
      <TotalCards :totals="overall" />
    </section>

    <section>
      <h2>Este mês</h2>
      <p class="muted">Somente as movimentações do mês atual.</p>
      <TotalCards :totals="currentMonth" />
    </section>

    <RouterLink class="more" :to="{ name: 'reports' }">Ver mês a mês →</RouterLink>
  </div>
</template>

<style scoped>
.blocks {
  display: grid;
  gap: 24px;
}

h2 {
  font-size: 1rem;
  font-weight: 600;
}

p {
  margin-bottom: 10px;
}

.more {
  color: var(--accent);
  text-decoration: none;
}
</style>
