import { useCallback, useMemo } from "react";
import { useModal, type ConfirmOptions } from "../context/ModalContext";

/**
 * Atajos semánticos sobre `useModal().confirm`.
 * - `confirmDelete`: tono destructivo y label "Eliminar" por defecto.
 * - `confirmAction`: confirmación neutral (desactivar, archivar, etc.).
 */
export function useConfirm() {
  const { confirm } = useModal();

  const confirmAction = useCallback(
    (opts: ConfirmOptions) => confirm(opts),
    [confirm],
  );

  const confirmDelete = useCallback(
    (opts: ConfirmOptions) =>
      confirm({ tone: "danger", confirmLabel: "Eliminar", ...opts }),
    [confirm],
  );

  return useMemo(
    () => ({ confirmAction, confirmDelete }),
    [confirmAction, confirmDelete],
  );
}
