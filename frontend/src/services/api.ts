import axios from 'axios'
import type { ApiErrorResponse } from '../types/product'

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
})

export class ApiError extends Error {
  code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error?.response?.data as ApiErrorResponse | undefined
    const payload = data?.error
    const message = payload?.message ?? 'Ocurrió un error inesperado.'
    const code = payload?.code ?? 'UNKNOWN_ERROR'
    return Promise.reject(new ApiError(code, message))
  },
)

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Ocurrió un error inesperado.'
}