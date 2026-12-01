import type { PaymentMethod } from '@/types/api'

export const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  pix: 'Pix',
  debit_card: 'Cartão de débito',
  credit_card: 'Cartão de crédito',
  cash: 'Dinheiro',
  bank_transfer: 'Transferência bancária',
  boleto: 'Boleto',
  other: 'Outro',
}
