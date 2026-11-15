/**
 * Formatea una fecha en formato YYYY-MM-DD a DD/MM/YYYY.
 * Si el formato no coincide, devuelve el valor original.
 */
export const formatDateDMY = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return dateStr;
};
