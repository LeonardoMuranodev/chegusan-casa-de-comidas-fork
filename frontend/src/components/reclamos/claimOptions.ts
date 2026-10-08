import {
  Clock,
  CreditCard,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  PackageX,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export interface ClaimOption {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const CLAIM_OPTIONS: ClaimOption[] = [
  {
    id: "PEDIDO_DEMORADO",
    label: "Demora en la entrega",
    description: "El pedido tardó más de lo pactado",
    icon: Clock,
  },
  {
    id: "PRODUCTO_ERRONEO",
    label: "Pedido incorrecto o incompleto",
    description: "Faltó algún producto o llegó equivocado",
    icon: PackageX,
  },
  {
    id: "CALIDAD_ALIMENTOS",
    label: "Calidad de la comida",
    description: "Temperatura, cocción o estado del producto",
    icon: UtensilsCrossed,
  },
  {
    id: "ATENCION_AL_CLIENTE",
    label: "Atención al cliente",
    description: "Inconvenientes con el personal o repartidor",
    icon: MessageCircle,
  },
  {
    id: "PROBLEMA_PAGO",
    label: "Problema con el pago",
    description: "Doble cobro, error en tarjeta o vuelto",
    icon: CreditCard,
  },
  {
    id: "SUGERENCIA",
    label: "Sugerencia o felicitación",
    description: "Ideas de nuevos platos o mejoras",
    icon: Lightbulb,
  },
  {
    id: "OTRO",
    label: "Otro motivo",
    description: "Cualquier otra consulta o reclamo",
    icon: HelpCircle,
  },
];
