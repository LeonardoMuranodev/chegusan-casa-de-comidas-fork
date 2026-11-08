/** Límites del motivo de cancelación, espejo de la validación del backend. */
export const CANCELLATION_REASON_MIN = 15;
export const CANCELLATION_REASON_MAX = 250;

/**
 * Opciones del prompt de motivo de cancelación.
 *
 * Se centralizan acá para que los cuatro flujos de cancelación (cliente y
 * administrador) pidan exactamente el mismo texto y los mismos límites.
 */
export function cancellationReasonPrompt(shortId: string) {
  return {
    title: "Motivo de cancelación",
    message: `Indicá por qué se cancela el pedido #${shortId}. El motivo queda registrado en el reporte de cancelaciones.`,
    label: "Motivo",
    placeholder: "Ej.: el cliente pidió cancelar porque se demoró la entrega",
    minLength: CANCELLATION_REASON_MIN,
    maxLength: CANCELLATION_REASON_MAX,
    confirmLabel: "Cancelar pedido",
    cancelLabel: "Volver",
    errorMessage: "El motivo debe tener al menos 15 caracteres.",
  };
}
