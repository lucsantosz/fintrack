import axios from 'axios'

const FALLBACK = 'Não foi possível concluir a operação. Tente novamente.'
const OFFLINE = 'Não foi possível conectar ao servidor.'

// Mensagens de validação que o Rails devolve em inglês
const TRANSLATIONS: Record<string, string> = {
  'Email has already been taken': 'Este e-mail já está cadastrado.',
  "Occurred on can't be in the future": 'A data não pode ser no futuro.',
  'Occurred on must be 2000 or later': 'A data deve ser a partir de 01/01/2000.',
  'Payment method is not included in the list': 'Forma de pagamento inválida.',
  'Notes is too long (maximum is 500 characters)': 'As observações passam de 500 caracteres.',
}

export function getErrorMessages(error: unknown): string[] {
  if (axios.isAxiosError(error)) {
    if (!error.response) return [OFFLINE]

    const errors = (error.response.data as { errors?: unknown } | undefined)?.errors
    if (Array.isArray(errors) && errors.length > 0)
      return errors.map((message) => TRANSLATIONS[String(message)] ?? String(message))
  }

  return [FALLBACK]
}
