<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { calendarDays, formatDate, monthRange, today } from '@/services/date'
import { monthName } from '@/services/summary'
import type { Category } from '@/types/api'

export interface Filters {
  from: string
  to: string
  kind: string
  category_id: string
}

const props = defineProps<{ filters: Filters; categories: Category[] }>()
const emit = defineEmits<{ apply: [filters: Filters]; close: [] }>()

// Rascunho: a lista só muda quando clicar em "Aplicar"
const draft = reactive<Filters>({ ...props.filters })
// true depois do primeiro clique no calendário, enquanto falta escolher o fim
const choosingEnd = ref(false)
const dialog = ref<HTMLDialogElement | null>(null)
const categoriesOpen = ref(false)
const categoryList = ref<HTMLElement | null>(null)

const now = today()
const start = draft.from || now
const view = reactive({ year: Number(start.slice(0, 4)), month: Number(start.slice(5, 7)) })

const KINDS = [
  { value: '', label: 'Todas' },
  { value: 'income', label: 'Entradas' },
  { value: 'expense', label: 'Saídas' },
]

const periods = [
  { label: 'Todo o período', from: '', to: '' },
  { label: 'Este mês', ...monthRange(0) },
  { label: 'Mês passado', ...monthRange(-1) },
]

const days = computed(() => calendarDays(view.year, view.month))
const viewKey = computed(() => `${view.year}-${String(view.month).padStart(2, '0')}`)
const options = computed(() => props.categories.filter((c) => !draft.kind || c.kind === draft.kind))

const periodText = computed(() => {
  if (choosingEnd.value) return `${formatDate(draft.from)}: clique no último dia do período.`
  if (draft.from && draft.to) {
    return draft.from === draft.to
      ? `Dia ${formatDate(draft.from)}`
      : `De ${formatDate(draft.from)} até ${formatDate(draft.to)}`
  }
  if (draft.from) return `A partir de ${formatDate(draft.from)}`
  if (draft.to) return `Até ${formatDate(draft.to)}`
  return 'Mostrando todas as datas. Clique nos dias para escolher.'
})

const categoryLabel = computed(
  () =>
    props.categories.find((c) => String(c.id) === draft.category_id)?.name ?? 'Todas as categorias',
)

async function toggleCategories() {
  categoriesOpen.value = !categoriesOpen.value
  if (!categoriesOpen.value) return
  await nextTick()
  categoryList.value?.scrollIntoView({ block: 'nearest' })
}

function chooseCategory(id: string) {
  draft.category_id = id
  categoriesOpen.value = false
}

// Com a lista de categorias aberta, o Esc fecha só a lista
function escape() {
  if (categoriesOpen.value) categoriesOpen.value = false
  else emit('close')
}

function chooseKind(kind: string) {
  draft.kind = kind
  const selected = props.categories.find((c) => String(c.id) === draft.category_id)
  if (kind && selected && selected.kind !== kind) draft.category_id = ''
}

function choosePeriod(period: { from: string; to: string }) {
  draft.from = period.from
  draft.to = period.to
  choosingEnd.value = false
  const shown = period.from || now
  view.year = Number(shown.slice(0, 4))
  view.month = Number(shown.slice(5, 7))
}

function chooseDay(day: string) {
  if (!choosingEnd.value) {
    // Um clique só já vale como um único dia
    draft.from = day
    draft.to = day
    choosingEnd.value = true
    return
  }
  if (day < draft.from) draft.from = day
  else draft.to = day
  choosingEnd.value = false
}

function changeMonth(step: number) {
  const date = new Date(Date.UTC(view.year, view.month - 1 + step, 1))
  view.year = date.getUTCFullYear()
  view.month = date.getUTCMonth() + 1
}

function inRange(day: string): boolean {
  return Boolean(draft.from || draft.to) && day >= (draft.from || day) && day <= (draft.to || day)
}

function clear() {
  categoriesOpen.value = false
  Object.assign(draft, { kind: '', category_id: '' })
  choosePeriod({ from: '', to: '' })
}

onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog
    ref="dialog"
    class="popup"
    aria-labelledby="filter-title"
    @cancel.prevent="escape"
    @click.self="emit('close')"
  >
    <form @submit.prevent="emit('apply', { ...draft })">
      <header>
        <h2 id="filter-title">Filtrar transações</h2>
        <button type="button" class="close" aria-label="Fechar" @click="emit('close')">×</button>
      </header>

      <div class="body">
        <section>
          <h3>Tipo</h3>
          <div class="options three">
            <button
              v-for="kind in KINDS"
              :key="kind.label"
              type="button"
              class="option"
              :class="[kind.value || 'all', { active: draft.kind === kind.value }]"
              :aria-pressed="draft.kind === kind.value"
              @click="chooseKind(kind.value)"
            >
              {{ kind.label }}
            </button>
          </div>
        </section>

        <section>
          <h3>Período</h3>
          <div class="options three">
            <button
              v-for="period in periods"
              :key="period.label"
              type="button"
              class="option"
              :class="{ active: draft.from === period.from && draft.to === period.to }"
              :aria-pressed="draft.from === period.from && draft.to === period.to"
              @click="choosePeriod(period)"
            >
              {{ period.label }}
            </button>
          </div>

          <div class="calendar">
            <div class="calendar-head">
              <button
                type="button"
                aria-label="Mês anterior"
                :disabled="viewKey <= '2000-01'"
                @click="changeMonth(-1)"
              >
                ‹
              </button>
              <strong>{{ monthName(viewKey) }} de {{ view.year }}</strong>
              <button
                type="button"
                aria-label="Próximo mês"
                :disabled="viewKey >= now.slice(0, 7)"
                @click="changeMonth(1)"
              >
                ›
              </button>
            </div>
            <div class="week" aria-hidden="true">
              <span v-for="(letter, i) in ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']" :key="i">
                {{ letter }}
              </span>
            </div>
            <div class="days">
              <template v-for="(day, i) in days" :key="day ?? i">
                <span v-if="!day"></span>
                <button
                  v-else
                  type="button"
                  :disabled="day > now"
                  :class="{
                    range: inRange(day),
                    edge: day === draft.from || day === draft.to,
                    today: day === now,
                  }"
                  :aria-label="formatDate(day)"
                  :aria-pressed="inRange(day)"
                  @click="chooseDay(day)"
                >
                  {{ Number(day.slice(8)) }}
                </button>
              </template>
            </div>
          </div>
          <p class="period-text" aria-live="polite">{{ periodText }}</p>
        </section>

        <section>
          <h3>Categoria</h3>
          <button
            type="button"
            class="select"
            aria-controls="category-list"
            :aria-expanded="categoriesOpen"
            :aria-label="`Categoria: ${categoryLabel}`"
            @click="toggleCategories"
          >
            <span>{{ categoryLabel }}</span>
            <span class="arrow" :class="{ open: categoriesOpen }" aria-hidden="true"></span>
          </button>
          <ul v-if="categoriesOpen" id="category-list" ref="categoryList" class="list">
            <li
              v-for="item in [{ id: '', name: 'Todas as categorias' }, ...options]"
              :key="item.id"
            >
              <button
                type="button"
                :class="{ chosen: draft.category_id === String(item.id) }"
                :aria-pressed="draft.category_id === String(item.id)"
                @click="chooseCategory(String(item.id))"
              >
                {{ item.name }}
              </button>
            </li>
          </ul>
        </section>
      </div>

      <footer>
        <button type="button" class="clear" @click="clear">Limpar</button>
        <button type="button" class="btn" @click="emit('close')">Cancelar</button>
        <button type="submit" class="btn btn-primary">Aplicar filtros</button>
      </footer>
    </form>
  </dialog>
</template>

<style scoped>
.popup {
  width: min(460px, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
  margin: auto;
  padding: 0;
  overflow: hidden;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-top: 3px solid var(--primary);
  border-radius: var(--radius);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
}

.popup::backdrop {
  background: rgba(0, 0, 0, 0.7);
}

form {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 30px);
}

header,
footer {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 20px;
}

header {
  justify-content: space-between;
  border-bottom: 1px solid var(--border);
}

footer {
  justify-content: flex-end;
  border-top: 1px solid var(--border);
}

h2 {
  font-size: 1.05rem;
  font-weight: 600;
}

h3 {
  margin-bottom: 8px;
  font-size: 0.85rem;
  font-weight: 600;
}

.close,
.clear,
.option,
.calendar button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  cursor: pointer;
}

.close {
  font-size: 1.5rem;
  line-height: 1;
  color: var(--muted);
}

.clear {
  margin-right: auto;
  font-size: 0.9rem;
  color: var(--accent);
}

.body {
  display: grid;
  gap: 20px;
  padding: 18px 20px;
  overflow-y: auto;
}

.options {
  display: grid;
  gap: 8px;
}

.three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.wrap {
  display: flex;
  flex-wrap: wrap;
}

.option {
  padding: 8px 12px;
  font-size: 0.85rem;
  color: var(--muted);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.option:hover {
  color: var(--text);
}

.option.active {
  color: #fff;
  background: var(--primary);
  border-color: var(--primary);
}

.option.all.active {
  background: #6d28d9;
  border-color: #8b5cf6;
}

.option.income.active {
  background: #15803d;
  border-color: #4ade80;
}

.option.expense.active {
  background: #b91c1c;
  border-color: #f87171;
}

.select {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 11px 14px;
  font: inherit;
  font-size: 0.9rem;
  text-align: left;
  color: var(--text);
  background: var(--input);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  cursor: pointer;
}

.select:hover,
.select[aria-expanded='true'] {
  border-color: var(--accent);
}

.arrow {
  width: 8px;
  height: 8px;
  margin-top: -4px;
  border-right: 2px solid var(--accent);
  border-bottom: 2px solid var(--accent);
  transform: rotate(45deg);
}

.arrow.open {
  margin-top: 4px;
  transform: rotate(225deg);
}

.list {
  max-height: 200px;
  margin: 4px 0 0;
  padding: 4px 0;
  overflow-y: auto;
  list-style: none;
  background: var(--input);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.list button {
  width: 100%;
  padding: 9px 14px;
  font: inherit;
  font-size: 0.9rem;
  text-align: left;
  color: var(--muted);
  background: none;
  border: 0;
  cursor: pointer;
}

.list button:hover {
  color: var(--text);
  background: var(--border);
}

.list button.chosen {
  color: #fff;
  background: var(--primary);
}

.calendar {
  margin-top: 12px;
  padding: 10px;
  background: var(--input);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.calendar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  font-size: 0.9rem;
}

.calendar-head button {
  width: 32px;
  height: 32px;
  font-size: 1.4rem;
  color: var(--accent);
}

.week,
.days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  row-gap: 2px;
  text-align: center;
}

.week {
  font-size: 0.75rem;
  color: var(--muted);
}

.days button {
  height: 32px;
  font-size: 0.85rem;
}

.days button:hover:not(:disabled):not(.edge) {
  background: var(--border);
}

.days button.today {
  box-shadow: inset 0 -2px var(--accent);
}

.days button.range {
  background: #14253d;
}

.days button.edge {
  color: #fff;
  background: var(--primary);
}

.calendar button:disabled {
  opacity: 0.25;
  cursor: default;
}

.period-text {
  margin-top: 8px;
  font-size: 0.8rem;
  color: var(--muted);
}
</style>
