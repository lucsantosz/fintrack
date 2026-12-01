export interface User {
  id: number
  name: string
  email: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export type Kind = 'income' | 'expense'

export interface Category {
  id: number
  name: string
  kind: Kind
  default: boolean
}

export type PaymentMethod =
  'pix' | 'debit_card' | 'credit_card' | 'cash' | 'bank_transfer' | 'boleto' | 'other'

export interface Transaction {
  id: number
  kind: Kind
  description: string
  amount_cents: number
  occurred_on: string
  payment_method: PaymentMethod | null
  notes: string | null
  category: Pick<Category, 'id' | 'name' | 'kind'>
}

export type TransactionPayload = Pick<
  Transaction,
  'kind' | 'description' | 'amount_cents' | 'occurred_on' | 'payment_method' | 'notes'
> & { category_id: number }
