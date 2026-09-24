export type PedidoEstado =
  | "Pendiente"
  | "Confirmado"
  | "Entregado"
  | "Cancelado";

export interface Pedido {
  id: number;
  fecha: string;
  items: string;
  total: number;
  estado: PedidoEstado;
  tipoEntrega?: string;
  direccion?: string;
  tiempoEstimado?: string;
}
