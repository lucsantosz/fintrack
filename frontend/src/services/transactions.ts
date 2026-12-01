import { http } from '@/services/http'
import type { Transaction } from '@/types/api'

// A API entrega no máximo 100 por vez, então percorre todas as páginas
export async function fetchAllTransactions(): Promise<Transaction[]> {
  const all: Transaction[] = []
  let page = 1
  let total = 0

  do {
    const response = await http.get<Transaction[]>('/transactions', {
      params: { page, per_page: 100 },
    })
    all.push(...response.data)
    total = Number(response.headers['x-total-count'] ?? all.length)
    if (response.data.length === 0) break
    page += 1
  } while (all.length < total)

  return all
}
