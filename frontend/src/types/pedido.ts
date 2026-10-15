/**
 * Nombre de un estado de pedido.
 *
 * Los estados son configurables desde el panel de administración (tabla
 * `order_statuses`), así que el tipo es un string libre: la pertenencia al
 * catálogo la valida el backend y la UI lo consume desde
 * `services/orderStatuses`.
 */
export type PedidoEstado = string;

export interface Pedido {
  id: number;
  fecha: string;
  dateTime?: string;
  items: string;
  total: number;
  estado: PedidoEstado;
  tipoEntrega?: string;
  direccion?: string;
  tiempoEstimado?: string;
}
