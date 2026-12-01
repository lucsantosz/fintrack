<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { OhVueIcon, addIcons } from 'oh-vue-icons'
import { CoListFilter, IoAddCircleOutline } from 'oh-vue-icons/icons'
import { http } from '@/services/http'
import { getErrorMessages } from '@/services/errors'
import { formatCents } from '@/services/money'
import { formatDate, today } from '@/services/date'
import FilterDialog, { type Filters } from '@/components/FilterDialog.vue'
import { PAYMENT_METHODS } from '@/services/payment'
import type { Category, Transaction } from '@/types/api'

addIcons(IoAddCircleOutline, CoListFilter)

const PER_PAGE = 20

const categories = ref<Category[]>([])
const transactions = ref<Transaction[]>([])
const total = ref(0)
const page = ref(1)
const loading = ref(true)
const listErrors = ref<string[]>([])

const filtersOpen = ref(false)
const totals = ref<{ income: number; expense: number } | null>(null)

const filters = reactive({ from: '', to: '', kind: '', category_id: '' })

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PER_PAGE)))
const hasFilters = computed(() => Object.values(filters).some(Boolean))

// Filtros ativos, mostrados como etiquetas
const chips = computed(() => {
  const list: { keys: (keyof Filters)[]; label: string }[] = []
  if (filters.kind) {
    list.push({ keys: ['kind'], label: filters.kind === 'income' ? 'Entradas' : 'Saídas' })
  }
  if (filters.from || filters.to) {
    const label =
      filters.from && filters.to
        ? filters.from === filters.to
          ? formatDate(filters.from)
          : `${formatDate(filters.from)} a ${formatDate(filters.to)}`
        : filters.from
          ? `Desde ${formatDate(filters.from)}`
          : `Até ${formatDate(filters.to)}`
    list.push({ keys: ['from', 'to'], label })
  }
  if (filters.category_id) {
    const category = categories.value.find((c) => String(c.id) === filters.category_id)
    list.push({ keys: ['category_id'], label: category?.name ?? 'Categoria' })
  }
  return list
})

function removeFilter(keys: (keyof Filters)[]) {
  for (const key of keys) filters[key] = ''
  applyFilters()
}

function confirmFilters(chosen: Filters) {
  Object.assign(filters, chosen)
  filtersOpen.value = false
  applyFilters()
}

const summary = computed(() => {
  const data = totals.value
  return [
    { key: 'income', label: 'Entradas', value: data ? formatCents(data.income) : '—' },
    { key: 'expense', label: 'Saídas', value: data ? formatCents(data.expense) : '—' },
    {
      key: data && data.income < data.expense ? 'balance negative' : 'balance',
      label: 'Saldo',
      value: data ? formatCents(data.income - data.expense) : '—',
    },
  ]
})

const days = computed(() => {
  const groups = new Map<string, Transaction[]>()
  for (const item of transactions.value) {
    const group = groups.get(item.occurred_on)
    if (group) group.push(item)
    else groups.set(item.occurred_on, [item])
  }
  return Array.from(groups, ([date, items]) => ({ date, items }))
})

function dayLabel(date: string): string {
  return date === today() ? `Hoje, ${formatDate(date)}` : formatDate(date)
}

let latestRequest = 0

function activeFilters() {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
}

// Soma todas as páginas do filtro, e não só a que está na tela
async function loadTotals(params: Record<string, string>, requestId: number) {
  const sum = { income: 0, expense: 0 }

  try {
    let current = 1
    let count = 0
    do {
      const response = await http.get<Transaction[]>('/transactions', {
        params: { ...params, page: current, per_page: 100 },
      })
      if (requestId !== latestRequest) return
      for (const item of response.data) sum[item.kind] += item.amount_cents
      count = Number(response.headers['x-total-count'] ?? response.data.length)
      current += 1
    } while ((current - 1) * 100 < count)

    totals.value = sum
  } catch {
    // sem os totais, o resumo mostra "—"; o erro da lista já é exibido
  }
}

async function loadTransactions() {
  const requestId = ++latestRequest
  loading.value = true
  listErrors.value = []
  totals.value = null

  try {
    const params = activeFilters()
    const response = await http.get<Transaction[]>('/transactions', {
      params: { ...params, page: page.value, per_page: PER_PAGE },
    })
    if (requestId !== latestRequest) return

    transactions.value = response.data
    total.value = Number(response.headers['x-total-count'] ?? response.data.length)

    if (page.value > totalPages.value) {
      page.value = totalPages.value
      await loadTransactions()
      return
    }

    loadTotals(params, requestId)
  } catch (error) {
    if (requestId !== latestRequest) return
    transactions.value = []
    total.value = 0
    listErrors.value = getErrorMessages(error)
  } finally {
    if (requestId === latestRequest) loading.value = false
  }
}

async function loadCategories() {
  try {
    const { data } = await http.get<Category[]>('/categories')
    categories.value = data
  } catch (error) {
    listErrors.value = getErrorMessages(error)
  }
}

function applyFilters() {
  page.value = 1
  loadTransactions()
}

function clearFilters() {
  Object.assign(filters, { from: '', to: '', kind: '', category_id: '' })
  applyFilters()
}

function goToPage(target: number) {
  page.value = target
  loadTransactions()
}

async function remove(transaction: Transaction) {
  if (!window.confirm(`Excluir a transação "${transaction.description}"?`)) return

  try {
    await http.delete(`/transactions/${transaction.id}`)
    await loadTransactions()
  } catch (error) {
    listErrors.value = getErrorMessages(error)
  }
}

onMounted(() => {
  loadCategories()
  loadTransactions()
})
</script>

<template>
  <header class="page-header header-row">
    <div>
      <h1>Transações</h1>
      <p class="muted">Suas receitas e despesas.</p>
    </div>
    <div class="header-actions">
      <button
        type="button"
        class="filter-toggle"
        :class="{ active: chips.length }"
        aria-label="Filtrar"
        title="Filtrar"
        aria-haspopup="dialog"
        @click="filtersOpen = true"
      >
        <OhVueIcon name="co-list-filter" aria-hidden="true" />
      </button>
      <RouterLink
        class="add"
        :to="{ name: 'transaction-new' }"
        aria-label="Nova transação"
        title="Nova transação"
      >
        <OhVueIcon name="io-add-circle-outline" :scale="1.8" aria-hidden="true" />
      </RouterLink>
    </div>
  </header>

  <section class="summary" aria-label="Resumo">
    <div v-for="card in summary" :key="card.label" class="total" :class="card.key">
      <span>{{ card.label }}</span>
      <strong>{{ card.value }}</strong>
    </div>
  </section>
  <div class="applied">
    <template v-if="hasFilters">
      <span class="applied-title">Filtrando por:</span>
      <button
        v-for="chip in chips"
        :key="chip.label"
        type="button"
        class="chip"
        :aria-label="`Remover filtro: ${chip.label}`"
        @click="removeFilter(chip.keys)"
      >
        {{ chip.label }} <span aria-hidden="true">×</span>
      </button>
      <button type="button" class="link" @click="clearFilters">Limpar filtros</button>
    </template>
  </div>

  <FilterDialog
    v-if="filtersOpen"
    :filters="filters"
    :categories="categories"
    @apply="confirmFilters"
    @close="filtersOpen = false"
  />

  <ul v-if="listErrors.length" class="errors" role="alert">
    <li v-for="message in listErrors" :key="message">{{ message }}</li>
  </ul>

  <p v-if="loading" class="muted">Carregando...</p>

  <section v-else-if="transactions.length === 0 && !listErrors.length" class="empty">
    <h2>
      {{ hasFilters ? 'Nenhuma transação com esses filtros' : 'Nenhuma transação registrada' }}
    </h2>
    <p class="muted">
      {{
        hasFilters
          ? 'Mude ou limpe os filtros.'
          : 'Clique no ícone de “+” para registrar uma entrada ou saída.'
      }}
    </p>
  </section>

  <div v-else-if="transactions.length" class="history">
    <section v-for="day in days" :key="day.date" class="day">
      <h2>{{ dayLabel(day.date) }}</h2>
      <ul>
        <li v-for="item in day.items" :key="item.id" class="row" :class="item.kind">
          <span class="marker" aria-hidden="true">{{ item.kind === 'income' ? '↑' : '↓' }}</span>
          <div class="info">
            <strong class="title">{{ item.description }}</strong>
            <div class="meta">
              <span>{{ item.kind === 'income' ? 'Entrada' : 'Saída' }}</span>
              <span>{{ item.category.name }}</span>
              <span>
                {{
                  item.payment_method ? PAYMENT_METHODS[item.payment_method] : 'Forma não informada'
                }}
              </span>
            </div>
            <p v-if="item.notes" class="notes">{{ item.notes }}</p>
          </div>
          <span class="amount">
            {{ item.kind === 'income' ? '+' : '−' }} {{ formatCents(item.amount_cents) }}
          </span>
          <div class="row-actions">
            <RouterLink class="link" :to="{ name: 'transaction-edit', params: { id: item.id } }">
              Editar
            </RouterLink>
            <button type="button" class="link danger" @click="remove(item)">Excluir</button>
          </div>
        </li>
      </ul>
    </section>
  </div>

  <nav v-if="!loading && total > 0" class="pagination" aria-label="Paginação">
    <span class="muted">{{ total }} {{ total === 1 ? 'transação' : 'transações' }}</span>
    <div v-if="totalPages > 1" class="actions">
      <button type="button" class="btn" :disabled="page <= 1" @click="goToPage(page - 1)">
        Anterior
      </button>
      <span>{{ page }} de {{ totalPages }}</span>
      <button type="button" class="btn" :disabled="page >= totalPages" @click="goToPage(page + 1)">
        Próxima
      </button>
    </div>
  </nav>
</template>

<style scoped>
.header-row,
.pagination {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.add {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  color: var(--accent);
  border-radius: 50%;
}

/* O desenho do ícone vem com traço preto fixo */
.add :deep(path) {
  stroke: currentColor;
}

.add:hover {
  color: #fff;
}

.summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.total,
.empty,
.day {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.total {
  padding: 18px 20px;
  border-top: 3px solid var(--accent);
}

.total.income {
  border-top-color: #4ade80;
}

.total.expense {
  border-top-color: var(--danger);
}

.total span {
  color: var(--muted);
  font-size: 0.9rem;
}

.total strong {
  display: block;
  margin-top: 6px;
  font-size: 1.6rem;
  font-weight: 600;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}

.total.income strong {
  color: #4ade80;
}

.total.expense strong,
.total.negative strong {
  color: var(--danger);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.filter-toggle {
  position: relative;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--muted);
  background: none;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
}

.filter-toggle :deep(svg) {
  width: 24px;
  height: 24px;
}

.filter-toggle:hover {
  color: #fff;
}

.filter-toggle.active {
  color: var(--accent);
}

.applied {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 16px 0;
}

.applied:empty {
  margin: 8px 0;
}

.applied-title {
  font-size: 0.8rem;
  color: var(--muted);
}

.chip {
  padding: 5px 10px;
  font: inherit;
  font-size: 0.8rem;
  color: var(--text);
  background: #101c2e;
  border: 1px solid var(--primary);
  border-radius: var(--radius);
  cursor: pointer;
}

.chip span {
  margin-left: 6px;
  color: var(--accent);
}

.errors {
  margin-bottom: 8px;
}

.empty {
  padding: 40px 20px;
  text-align: center;
}

.empty h2 {
  margin-bottom: 4px;
  font-size: 1rem;
}

.history {
  display: grid;
  gap: 12px;
}

.day h2 {
  padding: 10px 16px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
}

.day ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 16px;
  padding: 14px 16px;
}

.row + .row {
  border-top: 1px solid var(--border);
}

.row:hover {
  background: #181c22;
}

.marker {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  font-size: 1.2rem;
  border-radius: var(--radius);
}

.income .marker {
  background: #0f1f17;
  color: #4ade80;
}

.expense .marker {
  background: #221315;
  color: var(--danger);
}

.info {
  min-width: 0;
  overflow-wrap: anywhere;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  column-gap: 8px;
  font-size: 0.8rem;
  color: var(--muted);
}

.meta span + span {
  padding-left: 8px;
  border-left: 1px solid var(--border);
}

.notes {
  margin-top: 4px;
  font-size: 0.8rem;
  color: var(--muted);
  white-space: pre-line;
}

.amount {
  font-size: 1.05rem;
  font-weight: 600;
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.income .amount {
  color: #4ade80;
}

.expense .amount {
  color: var(--danger);
}

.row-actions {
  display: flex;
  gap: 4px;
}

.link {
  font: inherit;
  font-size: 0.85rem;
  padding: 4px 8px;
  background: none;
  border: 0;
  color: var(--accent);
  text-decoration: none;
  cursor: pointer;
}

.link.danger {
  color: var(--danger);
}

.pagination {
  display: flex;
  margin-top: 12px;
}

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 720px) {
  .summary {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .row {
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 8px 12px;
  }

  .amount,
  .row-actions {
    grid-column: 2;
    text-align: left;
  }
}
</style>
