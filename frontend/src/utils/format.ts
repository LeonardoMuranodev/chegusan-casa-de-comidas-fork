const esAR = new Intl.NumberFormat("es-AR");

export function formatPrice(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return String(value);
  return esAR.format(n);
}
