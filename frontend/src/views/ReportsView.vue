<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import TotalCards from '@/components/TotalCards.vue'
import { fetchAllTransactions } from '@/services/transactions'
import { getErrorMessages } from '@/services/errors'
import { formatCents } from '@/services/money'
import { monthName, sumTotals, totalsByMonth } from '@/services/summary'
import type { Transaction } from '@/types/api'

const transactions = ref<Transaction[]>([])
const loading = ref(true)
const errors = ref<string[]>([])
const selectedYear = ref('')

const years = computed(() =>
  [...new Set(transactions.value.map((t) => t.occurred_on.slice(0, 4)))].sort().reverse(),
)
const ofYear = computed(() =>
  transactions.value.filter((t) => t.occurred_on.startsWith(selectedYear.value)),
)
const months = computed(() => totalsByMonth(ofYear.value))
// A maior quantia do ano serve de referência para o tamanho das barras
const highest = computed(() => Math.max(1, ...months.value.flatMap((m) => [m.income, m.expense])))

function width(cents: number): string {
  return `${(cents / highest.value) * 100}%`
}

async function load() {
  loading.value = true
  errors.value = []

  try {
    transactions.value = await fetchAllTransactions()
    selectedYear.value = years.value[0] ?? ''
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
    <h1>Mês a mês</h1>
    <p class="muted">Quanto entrou e quanto saiu em cada mês.</p>
  </header>

  <p v-if="loading" class="muted">Carregando...</p>

  <section v-else-if="errors.length" class="card">
    <ul class="errors" role="alert">
      <li v-for="message in errors" :key="message">{{ message }}</li>
    </ul>
    <button type="button" class="btn" @click="load">Tentar novamente</button>
  </section>

  <section v-else-if="years.length === 0" class="card">
    <p class="muted">Registre uma transação para ver o resumo por mês.</p>
  </section>

  <template v-else>
    <div class="years" role="group" aria-label="Ano">
      <button
        v-for="year in years"
        :key="year"
        type="button"
        class="btn"
        :class="{ 'btn-primary': year === selectedYear }"
        :aria-pressed="year === selectedYear"
        @click="selectedYear = year"
      >
        {{ year }}
      </button>
    </div>

    <h2>Total de {{ selectedYear }}</h2>
    <TotalCards :totals="sumTotals(ofYear)" />

    <h2>Meses com movimentação</h2>
    <ul class="months">
      <li v-for="item in months" :key="item.month">
        <h3>{{ monthName(item.month) }}</h3>
        <div class="bars">
          <div class="line income">
            <span>Entrou</span>
            <div class="track"><div :style="{ width: width(item.income) }"></div></div>
            <strong>{{ formatCents(item.income) }}</strong>
          </div>
          <div class="line expense">
            <span>Saiu</span>
            <div class="track"><div :style="{ width: width(item.expense) }"></div></div>
            <strong>{{ formatCents(item.expense) }}</strong>
          </div>
        </div>
        <div class="balance" :class="{ negative: item.income < item.expense }">
          <span>Saldo do mês</span>
          <strong>{{ formatCents(item.income - item.expense) }}</strong>
        </div>
      </li>
    </ul>
  </template>
</template>

<style scoped>
.years {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

h2 {
  margin: 20px 0 10px;
  font-size: 1rem;
  font-weight: 600;
}

.months {
  margin: 0;
  padding: 0;
  list-style: none;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.months li {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr) 160px;
  align-items: center;
  gap: 16px;
  padding: 16px;
}

.months li + li {
  border-top: 1px solid var(--border);
}

h3 {
  font-size: 0.95rem;
  font-weight: 600;
}

.bars {
  display: grid;
  gap: 8px;
}

.line {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr) 130px;
  align-items: center;
  gap: 10px;
  font-size: 0.85rem;
}

.line strong,
.balance {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.track {
  height: 10px;
  background: var(--input);
}

.track div {
  height: 100%;
}

.income .track div {
  background: #4ade80;
}

.expense .track div {
  background: var(--danger);
}

.balance span {
  display: block;
  font-size: 0.8rem;
  color: var(--muted);
}

.balance.negative strong {
  color: var(--danger);
}

@media (max-width: 900px) {
  .months li {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  .balance {
    text-align: left;
  }

  .line {
    grid-template-columns: 48px minmax(0, 1fr) auto;
  }
}
</style>
