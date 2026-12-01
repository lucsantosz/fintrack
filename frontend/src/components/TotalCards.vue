<script setup lang="ts">
import { computed } from 'vue'
import { formatCents } from '@/services/money'
import type { Totals } from '@/services/summary'

const props = defineProps<{ totals: Totals }>()

const balance = computed(() => props.totals.income - props.totals.expense)
</script>

<template>
  <div class="cards">
    <div class="box income">
      <span>Entrou</span>
      <strong>{{ formatCents(totals.income) }}</strong>
    </div>
    <div class="box expense">
      <span>Saiu</span>
      <strong>{{ formatCents(totals.expense) }}</strong>
    </div>
    <div class="box" :class="{ negative: balance < 0 }">
      <span>Saldo</span>
      <strong>{{ formatCents(balance) }}</strong>
    </div>
  </div>
</template>

<style scoped>
.cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.box {
  padding: 18px 20px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-top: 3px solid var(--accent);
  border-radius: var(--radius);
}

.box span {
  font-size: 0.9rem;
  color: var(--muted);
}

.box strong {
  display: block;
  margin-top: 6px;
  font-size: 1.6rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.income {
  border-top-color: #4ade80;
}

.income strong {
  color: #4ade80;
}

.expense {
  border-top-color: var(--danger);
}

.expense strong,
.negative strong {
  color: var(--danger);
}

@media (max-width: 720px) {
  .cards {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
}
</style>
