import { ApiError } from "../services/api";

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | undefined | null): boolean {
  return Boolean(value && UUID_RE.test(value));
}

export function isValidationIdError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false;
  if (err.code !== "VALIDATION_ERROR") return false;
  return err.issues?.some((i: { field: string }) => i.field === "id") ?? false;
}
