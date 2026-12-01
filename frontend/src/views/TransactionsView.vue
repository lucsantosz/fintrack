<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { http } from '@/services/http'
import { getErrorMessages } from '@/services/errors'
import { centsToInput, formatCents, parseCents } from '@/services/money'
import type { Category, Kind, Transaction, TransactionPayload } from '@/types/api'

const PER_PAGE = 20

const categories = ref<Category[]>([])
const transactions = ref<Transaction[]>([])
const total = ref(0)
const page = ref(1)
const loading = ref(true)
const listErrors = ref<string[]>([])

const filters = reactive({ from: '', to: '', kind: '', category_id: '' })

const formOpen = ref(false)
const editingId = ref<number | null>(null)
const saving = ref(false)
const formErrors = ref<string[]>([])
const descriptionInput = ref<HTMLInputElement | null>(null)

const form = reactive({
  kind: 'expense' as Kind,
  description: '',
  amount: '',
  occurred_on: '',
  category_id: '' as number | '',
})

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PER_PAGE)))
const formCategories = computed(() => categories.value.filter((c) => c.kind === form.kind))
const filterCategories = computed(() =>
  categories.value.filter((c) => !filters.kind || c.kind === filters.kind),
)
const hasFilters = computed(() => Object.values(filters).some(Boolean))

function today(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// Formata sem converter para Date, para o fuso horário não mudar o dia
function formatDate(value: string): string {
  return value.split('-').reverse().join('/')
}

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
    formErrors.value = getErrorMessages(error)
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

async function openForm(transaction?: Transaction) {
  editingId.value = transaction?.id ?? null
  Object.assign(form, {
    kind: transaction?.kind ?? 'expense',
    description: transaction?.description ?? '',
    amount: transaction ? centsToInput(transaction.amount_cents) : '',
    occurred_on: transaction?.occurred_on ?? today(),
    category_id: transaction?.category.id ?? '',
  })
  formErrors.value = []
  formOpen.value = true
  if (categories.value.length === 0) loadCategories()

  await nextTick()
  descriptionInput.value?.focus()
}

async function save() {
  const cents = parseCents(form.amount)
  const problems: string[] = []

  if (!form.description.trim()) problems.push('Informe a descrição.')
  if (cents === null) problems.push('Informe um valor válido, como 125,50 (até 10.000.000,00).')
  if (!form.occurred_on || form.occurred_on < '2000-01-01' || form.occurred_on > '2100-12-31') {
    problems.push('Informe uma data entre 2000 e 2100.')
  }
  if (!form.category_id) problems.push('Escolha uma categoria.')

  formErrors.value = problems
  if (problems.length > 0 || cents === null || !form.category_id) return

  const transaction: TransactionPayload = {
    kind: form.kind,
    description: form.description.trim(),
    amount_cents: cents,
    occurred_on: form.occurred_on,
    category_id: form.category_id,
  }

  saving.value = true

  try {
    if (editingId.value === null) {
      await http.post('/transactions', { transaction })
      page.value = 1
    } else {
      await http.patch(`/transactions/${editingId.value}`, { transaction })
    }
    formOpen.value = false
    await loadTransactions()
  } catch (error) {
    formErrors.value = getErrorMessages(error)
  } finally {
    saving.value = false
  }
}

async function remove(transaction: Transaction) {
  if (!window.confirm(`Excluir a transação "${transaction.description}"?`)) return

  try {
    await http.delete(`/transactions/${transaction.id}`)
    if (editingId.value === transaction.id) formOpen.value = false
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
    <button type="button" class="btn btn-primary" @click="openForm()">Nova transação</button>
  </header>

  <form v-if="formOpen" class="panel" novalidate @submit.prevent="save">
    <h2>{{ editingId === null ? 'Nova transação' : 'Editar transação' }}</h2>

    <div class="grid">
      <label class="field">
        <span>Tipo</span>
        <select v-model="form.kind" @change="form.category_id = ''">
          <option value="expense">Despesa</option>
          <option value="income">Receita</option>
        </select>
      </label>
      <label class="field wide">
        <span>Descrição</span>
        <input ref="descriptionInput" v-model="form.description" type="text" maxlength="120" />
      </label>
      <label class="field">
        <span>Valor (R$)</span>
        <input v-model="form.amount" type="text" inputmode="decimal" placeholder="0,00" />
      </label>
      <label class="field">
        <span>Data</span>
        <input v-model="form.occurred_on" type="date" min="2000-01-01" max="2100-12-31" />
      </label>
      <label class="field">
        <span>Categoria</span>
        <select v-model="form.category_id">
          <option value="" disabled>Selecione</option>
          <option v-for="category in formCategories" :key="category.id" :value="category.id">
            {{ category.name }}
          </option>
        </select>
      </label>
    </div>

    <ul v-if="formErrors.length" class="errors" role="alert">
      <li v-for="message in formErrors" :key="message">{{ message }}</li>
    </ul>

    <div class="actions">
      <button type="submit" class="btn btn-primary" :disabled="saving">
        {{ saving ? 'Salvando...' : 'Salvar' }}
      </button>
      <button type="button" class="btn" :disabled="saving" @click="formOpen = false">
        Cancelar
      </button>
    </div>
  </form>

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
          <th class="number">Valor</th>
          <th><span class="sr-only">Ações</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in transactions" :key="item.id">
          <td>{{ formatDate(item.occurred_on) }}</td>
          <td class="description">{{ item.description }}</td>
          <td>{{ item.category.name }}</td>
          <td class="number" :class="item.kind">
            {{ item.kind === 'income' ? '+' : '−' }} {{ formatCents(item.amount_cents) }}
          </td>
          <td class="row-actions">
            <button type="button" class="link" @click="openForm(item)">Editar</button>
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
