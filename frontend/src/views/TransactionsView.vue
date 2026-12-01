<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { http } from '@/services/http'
import { getErrorMessages } from '@/services/errors'
import { formatCents } from '@/services/money'
import { formatDate } from '@/services/date'
import { PAYMENT_METHODS } from '@/services/payment'
import type { Category, Transaction } from '@/types/api'

const PER_PAGE = 20

const categories = ref<Category[]>([])
const transactions = ref<Transaction[]>([])
const total = ref(0)
const page = ref(1)
const loading = ref(true)
const listErrors = ref<string[]>([])

const filters = reactive({ from: '', to: '', kind: '', category_id: '' })

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PER_PAGE)))
const filterCategories = computed(() =>
  categories.value.filter((c) => !filters.kind || c.kind === filters.kind),
)
const hasFilters = computed(() => Object.values(filters).some(Boolean))

let latestRequest = 0

async function loadTransactions() {
  const requestId = ++latestRequest
  loading.value = true
  listErrors.value = []

  try {
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
    const response = await http.get<Transaction[]>('/transactions', {
      params: { ...params, page: page.value, per_page: PER_PAGE },
    })
    if (requestId !== latestRequest) return

    transactions.value = response.data
    total.value = Number(response.headers['x-total-count'] ?? response.data.length)

    if (page.value > totalPages.value) {
      page.value = totalPages.value
      await loadTransactions()
    }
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

function changeFilterKind() {
  filters.category_id = ''
  applyFilters()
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
    <RouterLink class="btn btn-primary button-link" :to="{ name: 'transaction-new' }">
      Nova transação
    </RouterLink>
  </header>

  <section class="panel">
    <div class="grid">
      <label class="field">
        <span>De</span>
        <input v-model="filters.from" type="date" @change="applyFilters" />
      </label>
      <label class="field">
        <span>Até</span>
        <input v-model="filters.to" type="date" @change="applyFilters" />
      </label>
      <label class="field">
        <span>Tipo</span>
        <select v-model="filters.kind" @change="changeFilterKind">
          <option value="">Todos</option>
          <option value="income">Receitas</option>
          <option value="expense">Despesas</option>
        </select>
      </label>
      <label class="field">
        <span>Categoria</span>
        <select v-model="filters.category_id" @change="applyFilters">
          <option value="">Todas</option>
          <option
            v-for="category in filterCategories"
            :key="category.id"
            :value="String(category.id)"
          >
            {{ category.name }}
          </option>
        </select>
      </label>
    </div>
    <div v-if="hasFilters" class="actions">
      <button type="button" class="btn" @click="clearFilters">Limpar filtros</button>
    </div>
  </section>

  <ul v-if="listErrors.length" class="errors" role="alert">
    <li v-for="message in listErrors" :key="message">{{ message }}</li>
  </ul>

  <p v-if="loading" class="muted">Carregando...</p>

  <section v-else-if="transactions.length === 0 && !listErrors.length" class="card">
    <p class="muted">
      {{ hasFilters ? 'Nenhuma transação com esses filtros.' : 'Nenhuma transação registrada.' }}
    </p>
  </section>

  <div v-else-if="transactions.length" class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Data</th>
          <th>Descrição</th>
          <th>Categoria</th>
          <th>Pagamento</th>
          <th class="number">Valor</th>
          <th><span class="sr-only">Ações</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in transactions" :key="item.id">
          <td>{{ formatDate(item.occurred_on) }}</td>
          <td class="description">{{ item.description }}</td>
          <td>{{ item.category.name }}</td>
          <td>{{ item.payment_method ? PAYMENT_METHODS[item.payment_method] : '—' }}</td>
          <td class="number" :class="item.kind">
            {{ item.kind === 'income' ? '+' : '−' }} {{ formatCents(item.amount_cents) }}
          </td>
          <td class="row-actions">
            <RouterLink class="link" :to="{ name: 'transaction-edit', params: { id: item.id } }">
              Editar
            </RouterLink>
            <button type="button" class="link danger" @click="remove(item)">Excluir</button>
          </td>
        </tr>
      </tbody>
    </table>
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

.button-link {
  text-decoration: none;
}

.pagination {
  display: flex;
  margin-top: 12px;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 16px;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.panel h2 {
  font-size: 1rem;
  font-weight: 600;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
}

.wide {
  grid-column: span 2;
}

.field input,
.field select {
  width: 100%;
  min-width: 0;
  font: inherit;
  padding: 8px 10px;
  background: var(--input);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.errors {
  margin-bottom: 8px;
}

.table-wrap {
  position: relative;
  overflow-x: auto;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

th,
td {
  padding: 11px 14px;
  text-align: left;
  white-space: nowrap;
  border-bottom: 1px solid var(--border);
}

th {
  font-weight: 600;
  color: var(--muted);
}

tbody tr:last-child td {
  border-bottom: 0;
}

.description {
  width: 100%;
  min-width: 180px;
  white-space: normal;
  overflow-wrap: anywhere;
}

.number {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.income {
  color: #4ade80;
}

.expense {
  color: var(--danger);
}

.link {
  font: inherit;
  text-decoration: none;
  padding: 0 6px;
  background: none;
  border: 0;
  color: var(--accent);
  cursor: pointer;
}

.link.danger {
  color: var(--danger);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

@media (max-width: 720px) {
  .wide {
    grid-column: auto;
  }
}
</style>
