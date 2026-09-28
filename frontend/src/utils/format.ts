const esAR = new Intl.NumberFormat("es-AR");

export function formatPrice(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return String(value);
  return esAR.format(n);
}

export function formatBranchAddress(branch: {
  street?: string | null;
  number?: string | null;
  city?: string | null;
}): string {
  const street = branch.street?.trim() ?? "";
  const number = branch.number?.trim() ?? "";
  const city = branch.city?.trim() ?? "";
  return `${street} ${number}, ${city}`.trim().replace(/^,/, "").trim() || "—";
}
