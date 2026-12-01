<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { http } from '@/services/http'
import { getErrorMessages } from '@/services/errors'
import { centsToInput, formatCents, parseCents } from '@/services/money'
import { dateError, formatDate, today } from '@/services/date'
import { PAYMENT_METHODS } from '@/services/payment'
import type { Category, Kind, PaymentMethod, Transaction, TransactionPayload } from '@/types/api'

const route = useRoute()
const router = useRouter()
const id = route.params.id ? Number(route.params.id) : null

const categories = ref<Category[]>([])
const errors = ref<string[]>([])
const loading = ref(true)
const loadFailed = ref(false)
const saving = ref(false)
const dateInput = ref<HTMLInputElement | null>(null)

const form = reactive({
  kind: 'expense' as Kind,
  amount: '',
  description: '',
  occurred_on: today(),
  category_id: '' as number | '',
  payment_method: '' as PaymentMethod | '',
  notes: '',
})

const isIncome = computed(() => form.kind === 'income')
const options = computed(() => categories.value.filter((c) => c.kind === form.kind))
const cents = computed(() => parseCents(form.amount))
const categoryName = computed(
  () => categories.value.find((c) => c.id === form.category_id)?.name ?? '—',
)

function chooseKind(kind: Kind) {
  if (form.kind === kind) return
  form.kind = kind
  form.category_id = ''
}

async function load() {
  loading.value = true
  loadFailed.value = false
  errors.value = []

  try {
    categories.value = (await http.get<Category[]>('/categories')).data

    if (id !== null) {
      const { data } = await http.get<Transaction>(`/transactions/${id}`)
      Object.assign(form, {
        kind: data.kind,
        amount: centsToInput(data.amount_cents),
        description: data.description,
        occurred_on: data.occurred_on,
        category_id: data.category.id,
        payment_method: data.payment_method ?? '',
        notes: data.notes ?? '',
      })
    }
  } catch (error) {
    loadFailed.value = true
    errors.value = getErrorMessages(error)
  } finally {
    loading.value = false
  }
}

async function save() {
  const problems: string[] = []
  // Com a data digitada pela metade, o navegador entrega um valor vazio
  const invalidDate = dateInput.value?.validity.badInput
    ? 'Informe uma data completa e válida.'
    : dateError(form.occurred_on)

  if (cents.value === null)
    problems.push('Informe um valor válido, como 125,50 (até 10.000.000,00).')
  if (!form.description.trim()) problems.push('Informe a descrição.')
  if (invalidDate) problems.push(invalidDate)
  if (!form.category_id) problems.push('Escolha uma categoria.')
  if (!form.payment_method) problems.push('Escolha a forma de pagamento ou recebimento.')

  errors.value = problems
  if (problems.length || cents.value === null || !form.category_id || !form.payment_method) return

  const transaction: TransactionPayload = {
    kind: form.kind,
    amount_cents: cents.value,
    description: form.description.trim(),
    occurred_on: form.occurred_on,
    category_id: form.category_id,
    payment_method: form.payment_method,
    notes: form.notes.trim() || null,
  }

  saving.value = true

  try {
    if (id === null) await http.post('/transactions', { transaction })
    else await http.patch(`/transactions/${id}`, { transaction })
    await router.push({ name: 'transactions' })
  } catch (error) {
    errors.value = getErrorMessages(error)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <header class="page-header">
    <RouterLink class="back" :to="{ name: 'transactions' }">← Voltar para transações</RouterLink>
    <h1>{{ id === null ? 'Nova transação' : 'Editar transação' }}</h1>
    <p class="muted">Registre o dinheiro que entrou ou saiu e os detalhes da movimentação.</p>
  </header>

  <p v-if="loading" class="muted">Carregando...</p>

  <section v-else-if="loadFailed" class="card">
    <ul class="errors" role="alert">
      <li v-for="message in errors" :key="message">{{ message }}</li>
    </ul>
    <button type="button" class="btn" @click="load">Tentar novamente</button>
  </section>

  <form v-else class="layout" novalidate @submit.prevent="save">
    <div class="sections">
      <fieldset>
        <legend>1. Tipo de movimentação</legend>
        <p class="muted">O dinheiro está entrando ou saindo?</p>
        <div class="kinds">
          <label class="kind income" :class="{ selected: isIncome }">
            <input type="radio" name="kind" :checked="isIncome" @change="chooseKind('income')" />
            <strong>↑ Entrada</strong>
            <span>Estou recebendo dinheiro: salário, venda, reembolso.</span>
          </label>
          <label class="kind expense" :class="{ selected: !isIncome }">
            <input type="radio" name="kind" :checked="!isIncome" @change="chooseKind('expense')" />
            <strong>↓ Saída</strong>
            <span>Estou gastando dinheiro: compra, conta, pagamento.</span>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>2. Detalhes</legend>
        <div class="grid">
          <label class="field">
            <span>Valor (R$)</span>
            <input v-model="form.amount" type="text" inputmode="decimal" placeholder="0,00" />
            <small>Exemplo: 1.250,50</small>
          </label>
          <label class="field">
            <span>{{ isIncome ? 'Data do recebimento' : 'Data do gasto' }}</span>
            <input
              ref="dateInput"
              v-model="form.occurred_on"
              type="date"
              min="2000-01-01"
              :max="today()"
            />
            <small>Não pode ser uma data futura.</small>
          </label>
          <label class="field full">
            <span>Descrição</span>
            <input v-model="form.description" type="text" maxlength="120" />
            <small>
              {{ isIncome ? 'De onde veio esse dinheiro?' : 'Com o que você gastou?' }}
            </small>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>3. Classificação</legend>
        <div class="grid">
          <label class="field">
            <span>Categoria</span>
            <select v-model="form.category_id">
              <option value="" disabled>Selecione</option>
              <option v-for="category in options" :key="category.id" :value="category.id">
                {{ category.name }}
              </option>
            </select>
          </label>
          <label class="field">
            <span>{{ isIncome ? 'Forma de recebimento' : 'Forma de pagamento' }}</span>
            <select v-model="form.payment_method">
              <option value="" disabled>Selecione</option>
              <option v-for="(label, value) in PAYMENT_METHODS" :key="value" :value="value">
                {{ label }}
              </option>
            </select>
          </label>
          <label class="field full">
            <span>Observações (opcional)</span>
            <textarea v-model="form.notes" rows="3" maxlength="500"></textarea>
            <small>{{ form.notes.length }}/500. Não coloque senhas nem dados de cartão.</small>
          </label>
        </div>
      </fieldset>
    </div>

    <aside class="summary" :class="form.kind">
      <h2>Resumo</h2>
      <p class="total">{{ isIncome ? '+' : '−' }} {{ formatCents(cents ?? 0) }}</p>
      <p class="muted">
        {{ isIncome ? 'Esse valor entra no seu saldo.' : 'Esse valor sai do seu saldo.' }}
      </p>
      <dl class="details">
        <div>
          <dt>Descrição</dt>
          <dd>{{ form.description.trim() || '—' }}</dd>
        </div>
        <div>
          <dt>Data</dt>
          <dd>{{ dateError(form.occurred_on) ? '—' : formatDate(form.occurred_on) }}</dd>
        </div>
        <div>
          <dt>Categoria</dt>
          <dd>{{ categoryName }}</dd>
        </div>
        <div>
          <dt>Forma</dt>
          <dd>{{ form.payment_method ? PAYMENT_METHODS[form.payment_method] : '—' }}</dd>
        </div>
      </dl>

      <ul v-if="errors.length" class="errors" role="alert">
        <li v-for="message in errors" :key="message">{{ message }}</li>
      </ul>

      <button type="submit" class="btn btn-primary" :disabled="saving">
        {{ saving ? 'Salvando...' : 'Salvar transação' }}
      </button>
      <RouterLink class="cancel" :to="{ name: 'transactions' }">Cancelar</RouterLink>
    </aside>
  </form>
</template>

<style scoped>
.back,
.cancel {
  font-size: 0.85rem;
  color: var(--accent);
  text-decoration: none;
}

.cancel {
  text-align: center;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  align-items: start;
  gap: 16px;
}

.sections {
  display: grid;
  gap: 16px;
  min-width: 0;
}

fieldset,
.summary {
  margin: 0;
  min-width: 0;
  padding: 20px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

legend {
  float: left;
  width: 100%;
  margin-bottom: 12px;
  padding: 0;
  font-weight: 600;
}

legend + * {
  clear: both;
}

.kinds,
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.kinds {
  margin-top: 12px;
}

.kind {
  position: relative;
  display: grid;
  gap: 4px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  cursor: pointer;
}

.kind input {
  position: absolute;
  opacity: 0;
}

.kind:focus-within {
  outline: 2px solid var(--accent);
}

.kind span,
small {
  font-size: 0.8rem;
  color: var(--muted);
}

.kind.income strong {
  color: #4ade80;
}

.kind.expense strong {
  color: var(--danger);
}

.kind.income.selected {
  border-color: #4ade80;
  background: #0f1f17;
}

.kind.expense.selected {
  border-color: var(--danger);
  background: #221315;
}

.full {
  grid-column: 1 / -1;
}

.field input,
.field select,
.field textarea {
  width: 100%;
  min-width: 0;
  font: inherit;
  padding: 10px 12px;
  background: var(--input);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.field textarea {
  resize: vertical;
}

.summary {
  position: sticky;
  top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border-top: 3px solid var(--danger);
}

.summary.income {
  border-top-color: #4ade80;
}

.summary h2 {
  font-size: 1rem;
}

.total {
  font-size: 1.7rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.summary.income .total {
  color: #4ade80;
}

.summary.expense .total {
  color: var(--danger);
}

.summary .details div {
  grid-template-columns: 90px minmax(0, 1fr);
  font-size: 0.85rem;
}

@media (max-width: 1000px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .summary {
    position: static;
  }
}

@media (max-width: 560px) {
  .kinds,
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
