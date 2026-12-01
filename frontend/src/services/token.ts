const TOKEN_KEY = 'fintrack_token'
let memoryToken: string | null = null

export function readToken(): string | null {
  if (memoryToken) return memoryToken

  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveToken(token: string): void {
  memoryToken = token

  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // sem armazenamento disponível: a sessão fica só em memória
  }
}

export function clearToken(): void {
  memoryToken = null

  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // nada a limpar
  }
}
