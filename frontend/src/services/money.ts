const MAX_CENTS = 1_000_000_000

const formatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatCents(cents: number): string {
  return formatter.format(cents / 100)
}

// Aceita "1234", "1234,5", "1234,56" e "1.234,56". Retorna null quando o valor é inválido.
export function parseCents(input: string): number | null {
  const text = input.trim()
  if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(text)) return null

  const [whole = '', decimals = ''] = text.replace(/\./g, '').split(',')
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, '0'))

  return cents > 0 && cents <= MAX_CENTS ? cents : null
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',')
}
