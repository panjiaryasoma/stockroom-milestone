import type { Product, ProductInput } from './inventory'

export type Session = { accessToken: string; username: string; role: 'Admin' | 'Viewer' }

async function request<T>(path: string, init?: RequestInit, token?: string, onUnauthorized?: () => void): Promise<T> {
  const response = await fetch('/api' + path, {
    ...init, headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}), ...init?.headers }
  })
  if (!response.ok) {
    if (response.status === 401) onUnauthorized?.()
    const problem = await response.json().catch(() => null)
    const errors = problem?.errors && typeof problem.errors === 'object'
      ? Object.values(problem.errors).flat().filter((x): x is string => typeof x === 'string').join(' ') : ''
    const title = typeof problem?.title === 'string' ? problem.title : 'HTTP ' + response.status
    throw new Error(errors || title)
  }
  if (response.status === 204) return undefined as T
  return await response.json() as T
}

export function login(username: string, password: string) {
  return request<Session>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) })
}

export function productApi(token: string, onUnauthorized: () => void) {
  const products = <T>(path = '', init?: RequestInit) => request<T>('/products' + path, init, token, onUnauthorized)
  return {
    list: (signal?: AbortSignal) => products<Product[]>('', { signal }),
    create: (input: ProductInput) => products<Product>('', { method: 'POST', body: JSON.stringify(input) }),
    update: (id: number, input: ProductInput) => products<void>('/' + id, { method: 'PUT', body: JSON.stringify(input) }),
    remove: (id: number) => products<void>('/' + id, { method: 'DELETE' })
  }
}
