export type PedidoEstado =
  | "Pendiente"
  | "Confirmado"
  | "En camino"
  | "Entregado";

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