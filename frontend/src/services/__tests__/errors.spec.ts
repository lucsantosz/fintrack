import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { getErrorMessages } from '../errors'

function apiError(status: number, data: unknown) {
  const config = { headers: {} } as InternalAxiosRequestConfig
  const response = { status, statusText: '', headers: {}, config, data } as AxiosResponse

  return new AxiosError('Request failed', AxiosError.ERR_BAD_REQUEST, config, null, response)
}

describe('getErrorMessages', () => {
  it('returns the messages sent by the API', () => {
    expect(getErrorMessages(apiError(422, { errors: ['E-mail inválido'] }))).toEqual([
      'E-mail inválido',
    ])
  })

  it('reports when the server is unreachable', () => {
    expect(getErrorMessages(new AxiosError('Network Error'))).toEqual([
      'Não foi possível conectar ao servidor.',
    ])
  })

  it('falls back to a generic message', () => {
    expect(getErrorMessages(new Error('x'))).toEqual([
      'Não foi possível concluir a operação. Tente novamente.',
    ])
  })
})
