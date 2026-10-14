import { useSearchParams } from "react-router-dom";
import type { TabOption } from "../../../ui/Tabs";

/**
 * Estado de tabs sincronizado con un query param (deep-linkeable).
 * Si el param falta o es inválido, usa la primera opción sin escribir la URL.
 */
export function useTabParam(
  paramKey: string,
  options: TabOption[],
): [active: string, onChange: (id: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams();

  const requested = searchParams.get(paramKey) ?? options[0].id;
  const active = options.some((option) => option.id === requested)
    ? requested
    : options[0].id;

  const handleChange = (id: string) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (id === options[0].id) next.delete(paramKey);
      else next.set(paramKey, id);
      return next;
    });
  };

  return [active, handleChange];
}
