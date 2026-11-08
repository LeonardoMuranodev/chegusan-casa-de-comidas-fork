import { useEffect } from "react";

// Contador global: permite que varios overlays se superpongan sin pisarse.
// El scroll solo se desbloquea cuando el último de ellos se desmonta.
let lockCount = 0;
let prevHtmlOverflow = "";
let prevBodyOverflow = "";

/**
 * Bloquea el scroll del documento mientras `active` sea true.
 * Se bloquea también <html>: en mobile el scrollbar vive en el elemento
 * raíz y el overflow del body no lo frena.
 *
 * Seguro con overlays anidados o encadenados: restaura los valores previos
 * recién cuando todas las instancias que lo bloquearon se desactivan.
 */
export function useScrollLock(active = true): void {
  useEffect(() => {
    if (!active) return;
    if (lockCount === 0) {
      prevHtmlOverflow = document.documentElement.style.overflow;
      prevBodyOverflow = document.body.style.overflow;
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
    }
    lockCount += 1;
    return () => {
      lockCount -= 1;
      if (lockCount === 0) {
        document.documentElement.style.overflow = prevHtmlOverflow;
        document.body.style.overflow = prevBodyOverflow;
      }
    };
  }, [active]);
}
