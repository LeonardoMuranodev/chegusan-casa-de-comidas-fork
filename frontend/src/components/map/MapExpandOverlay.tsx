import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface MapExpandOverlayProps {
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/**
 * Capa de ampliación del mapa.
 * - Móvil: ocupa toda la pantalla.
 * - Desktop: panel centrado de ~60% del viewport.
 *
 * Se monta en un portal sobre document.body a propósito: los ancestros con
 * `backdrop-filter` (por ejemplo el panel del checkout) se vuelven bloque
 * contenedor de los descendientes `position: fixed`, y sin el portal el overlay
 * quedaría encerrado dentro de ese panel en vez de medir el viewport.
 *
 * Es autocontenida (no usa el ModalContext global) para que el componente
 * de mapa pueda reusarse sin dependencias extra.
 */
export default function MapExpandOverlay({
  onClose,
  title = "Mapa ampliado",
  children,
}: MapExpandOverlayProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);

    // Bloquea el scroll del fondo mientras el mapa está ampliado. Se bloquea
    // también el elemento raíz: en mobile el scrollbar vive en <html> y el
    // overflow del body no lo frena.
    const root = document.documentElement;
    const prevRootOverflow = root.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    root.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      root.style.overflow = prevRootOverflow;
      document.body.style.overflow = prevBodyOverflow;
      prevFocus?.focus?.();
    };
  }, []);

  const overlay = (
    <div
      className="fixed inset-0 z-200 flex items-center justify-center overflow-hidden bg-surface/80 backdrop-blur-md"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex flex-col overflow-hidden border border-cream/13 bg-cream/5 backdrop-blur-xl text-cream shadow-2xl
                   h-full w-full rounded-none
                   sm:h-[60vh] sm:w-[60vw] sm:max-h-[760px] sm:max-w-[1000px] sm:rounded-28"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Cerrar el mapa ampliado"
          className="absolute right-2 top-2 z-[1001] grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-ink/80 text-cream transition-colors hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="relative min-h-0 flex-1 overscroll-contain">
          {children}
        </div>
      </div>
    </div>
  );

  return createPortal(overlay, document.body);
}
