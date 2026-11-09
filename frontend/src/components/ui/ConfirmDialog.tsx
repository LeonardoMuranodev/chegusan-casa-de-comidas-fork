import type { ReactNode } from "react";
import Modal, { type ModalAction } from "./Modal";

export type ConfirmTone = "default" | "danger";

interface ConfirmDialogProps {
  title: string;
  message: string;
  /** Contenido extra bajo el mensaje (listas, formularios, etc.). */
  children?: ReactNode;
  tone?: ConfirmTone;
  confirmLabel?: string;
  /** `null` convierte el diálogo en un alert de un solo botón. */
  cancelLabel?: string | null;
  busy?: boolean;
  busyLabel?: string;
  /** Deshabilita confirmar sin mostrar el estado de carga. */
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Diálogo de confirmación/aviso. Sólo dibuja: el estado y las promesas viven
 * en `ModalContext`.
 */
export default function ConfirmDialog({
  title,
  message,
  children,
  tone = "default",
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  busy = false,
  busyLabel = "Procesando...",
  confirmDisabled = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const isDanger = tone === "danger";
  const confirmVariant = isDanger ? "danger" : "primary";
  const disabled = busy || confirmDisabled;

  const actions: ModalAction[] =
    cancelLabel === null
      ? [
          {
            label: busy ? busyLabel : confirmLabel,
            variant: confirmVariant,
            disabled,
            onClick: onConfirm,
          },
        ]
      : [
          {
            label: cancelLabel,
            variant: "secondary",
            disabled: busy,
            onClick: onCancel,
          },
          {
            label: busy ? busyLabel : confirmLabel,
            variant: confirmVariant,
            disabled,
            onClick: onConfirm,
          },
        ];

  return (
    <Modal
      danger={isDanger}
      title={title}
      message={message}
      onClose={onCancel}
      actions={actions}
    >
      {children}
    </Modal>
  );
}
