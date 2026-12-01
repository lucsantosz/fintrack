export function today(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// Formata sem converter para Date, para o fuso horário não mudar o dia
export function formatDate(value: string): string {
  return value.split('-').reverse().join('/')
}

// Retorna a mensagem de erro ou null quando a data é válida
export function dateError(value: string, limit = today()): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return 'Informe uma data completa e válida.'

  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return 'Essa data não existe.'
  if (year < 2000) return 'A data deve ser a partir de 01/01/2000.'
  if (value > limit) return 'A data não pode ser no futuro.'

  return null
}

// Dias de um mês para o calendário; null são os espaços antes do dia 1 (semana começa no domingo)
export function calendarDays(year: number, month: number): (string | null)[] {
  const offset = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const prefix = `${year}-${String(month).padStart(2, '0')}`

  return [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length }, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`),
  ]
}

// Primeiro e último dia de um mês (0 = atual, -1 = anterior), sem passar de hoje
export function monthRange(offset: number, reference = today()) {
  const [year = 0, month = 1] = reference.split('-').map(Number)
  const iso = (date: Date) => date.toISOString().slice(0, 10)
  const from = iso(new Date(Date.UTC(year, month - 1 + offset, 1)))
  const to = offset === 0 ? reference : iso(new Date(Date.UTC(year, month + offset, 0)))

  return { from, to }
}
