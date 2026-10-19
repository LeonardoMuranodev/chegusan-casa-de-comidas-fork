import { useEffect, useState } from "react";

/**
 * Retrasa la propagación de un valor para no disparar requests en cada
 * keystroke o en cada movimiento del pin.
 */
export function useDebouncedValue<T>(value: T, delayMs = 500): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
