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
