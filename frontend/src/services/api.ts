import axios from "axios";
import type { ApiErrorResponse } from "../types/product";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export const api = axios.create({
  baseURL: `${API_BASE}/api`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export class ApiError extends Error {
  code: string;
  status?: number;
  issues?: any[];
  details?: Record<string, any>;

  constructor(
    code: string,
    message: string,
    status?: number,
    issues?: any[],
    details?: Record<string, any>,
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.issues = issues;
    this.details = details;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Retry con rotación de cookies en 401 (excluir /auth/me para evitar loop en incógnito)
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== "/auth/login" &&
      originalRequest.url !== "/auth/refresh" &&
      originalRequest.url !== "/auth/me"
    ) {
      originalRequest._retry = true;
      try {
        await axios.post(
          `${API_BASE}/api/auth/refresh`,
          {},
          { withCredentials: true },
        );
        return api(originalRequest);
      } catch (err) {
        // Redirigir si caducó el refresh token (al portal que corresponda)
        window.location.href = window.location.pathname.startsWith("/admin")
          ? "/admin/login"
          : "/login";
        return Promise.reject(err);
      }
    }

    const status = error?.response?.status as number | undefined;
    const data = error?.response?.data as ApiErrorResponse | undefined;
    const payload = data?.error;
    const message = payload?.message ?? "Ocurrió un error inesperado.";
    const code = payload?.code ?? "UNKNOWN_ERROR";
    const issues = (payload as any)?.issues;
    const details = (payload as any)?.details;
    return Promise.reject(new ApiError(code, message, status, issues, details));
  },
);

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Ocurrió un error inesperado.";
}
