<template>
  <header class="page-header">
    <h1>Visão geral</h1>
    <p class="muted">Resumo das suas finanças.</p>
  </header>

  <section class="stats">
    <div v-for="label in ['Receitas', 'Despesas', 'Saldo']" :key="label" class="stat">
      <span class="muted">{{ label }}</span>
      <strong>—</strong>
    </div>
  </section>

  <section class="card">
    <h2>Gráficos</h2>
    <p class="muted">Os valores e os gráficos ainda estão em desenvolvimento.</p>
  </section>
</template>
