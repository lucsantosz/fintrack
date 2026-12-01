import axios from 'axios'

const FALLBACK = 'Não foi possível concluir a operação. Tente novamente.'
const OFFLINE = 'Não foi possível conectar ao servidor.'

export function getErrorMessages(error: unknown): string[] {
  if (axios.isAxiosError(error)) {
    if (!error.response) return [OFFLINE]

    const errors = (error.response.data as { errors?: unknown } | undefined)?.errors
    if (Array.isArray(errors) && errors.length > 0) return errors.map(String)
  }

  return [FALLBACK]
}
