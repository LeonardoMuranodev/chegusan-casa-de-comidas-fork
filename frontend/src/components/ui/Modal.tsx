import { useEffect, useId, useRef } from "react";
import Button from "./Button";

export interface ModalAction {
  label: string;
  variant?: "primary" | "secondary";
  onClick: () => void;
  disabled?: boolean;
}

interface ModalProps {
  title: string;
  message: string;
  actions: ModalAction[];
  danger?: boolean;
  onClose?: () => void;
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
  actions,
  danger = false,
  onClose,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;

    // Foco inicial en la primera acción disponible.
    const firstFocusable = getFocusable(panel!)[0];
    if (firstFocusable) firstFocusable.focus();
    else panel?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current?.();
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
        if (event.target === event.currentTarget) onCloseRef.current?.();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        tabIndex={-1}
        className={`bg-cream/5 backdrop-blur-xl border p-6 rounded-28 max-w-sm w-full max-h-[92dvh] overflow-y-auto overscroll-contain text-center text-cream shadow-2xl outline-none ${
          danger ? "border-red-500/30" : "border-cream/13"
        }`}
      >
        <h2
          id={titleId}
          className={`font-display text-2xl font-bold uppercase mb-2 text-balance ${
            danger ? "text-red-500" : ""
          }`}
        >
          {title}
        </h2>
        <p id={messageId} className="text-sm text-cream/80 mb-6 font-bold">
          {message}
        </p>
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
      </div>
    </div>
  );
}
