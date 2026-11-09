import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import Button from "./Button";
import { useScrollLock } from "../../hooks/useScrollLock";

export interface ModalAction {
  label: string;
  variant?: "primary" | "secondary" | "danger";
  onClick: () => void;
  disabled?: boolean;
}

interface ModalProps {
  title: string;
  message: string;
  /** Contenido libre debajo del mensaje (listas, formularios, etc.). */
  children?: ReactNode;
  /** Acciones del pie. Si se omite, el modal funciona como alert. */
  actions?: ModalAction[];
  danger?: boolean;
  onClose: () => void;
}

function getFocusable(root: HTMLElement): HTMLElement[] {
  return [
    ...root.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    ),
  ].filter((el) => !el.hasAttribute("disabled") && el.tabIndex !== -1);
}

export default function Modal({
  title,
  message,
  children,
  actions,
  danger = false,
  onClose,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();
  const messageId = useId();

  // Bloquea el scroll del fondo mientras el modal está montado.
  useScrollLock();

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;

    // Foco inicial: el control marcado con data-autofocus (por ejemplo el
    // textarea de un prompt) o, si no hay, el primer control disponible.
    const preferred = panel?.querySelector<HTMLElement>("[data-autofocus]");
    const firstFocusable = preferred ?? (panel ? getFocusable(panel)[0] : undefined);
    if (firstFocusable) firstFocusable.focus();
    else panel?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const items = getFocusable(panel);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      prevFocus?.focus?.();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-200 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-md"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        tabIndex={-1}
        className={`relative bg-cream/5 backdrop-blur-xl border p-6 rounded-28 max-w-sm w-full max-h-[92dvh] overflow-y-auto overscroll-contain scroll-area text-center text-cream shadow-2xl outline-none ${
          danger ? "border-red-500/30" : "border-cream/13"
        }`}
      >
        <button
          type="button"
          onClick={() => onCloseRef.current()}
          aria-label="Cerrar"
          title="Cerrar"
          className="absolute top-3 right-3 w-9 h-9 grid place-items-center rounded-full text-cream/60 hover:text-cream hover:bg-cream/10 transition-colors motion-reduce:transition-none cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <h2
          id={titleId}
          className={`font-display text-2xl font-bold uppercase mb-2 text-balance pr-10 ${
            danger ? "text-red-500" : ""
          }`}
        >
          {title}
        </h2>
        <p id={messageId} className="text-sm text-cream/80 mb-6 font-bold">
          {message}
        </p>

        {children && <div className="mb-6 text-left">{children}</div>}

        {actions && actions.length > 0 && (
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            {actions.map((action, i) => (
              <Button
                key={`${action.label}-${i}`}
                onClick={action.onClick}
                disabled={action.disabled}
                variant={action.variant ?? "primary"}
                className="flex-1"
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
