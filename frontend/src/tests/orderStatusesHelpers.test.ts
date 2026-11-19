import { describe, it, expect } from "vitest";
import {
  FALLBACK_ORDER_STATUSES,
  getDeliveryEtaEstados,
  getFlowEstados,
  type OrderStatusDto,
} from "../services/orderStatuses";

const makeStatus = (
  name: string,
  overrides: Partial<OrderStatusDto> = {},
): OrderStatusDto => ({
  id: name,
  name,
  color: null,
  sortOrder: 0,
  isTerminal: false,
  isCancellation: false,
  clientCancellable: false,
  isActive: true,
  isInitial: false,
  isCompleted: false,
  triggersDeliveryEta: false,
  isArchived: false,
  transitions: [],
  ...overrides,
});

describe("roles del catálogo de estados", () => {
  it("el fallback replica los roles históricos", () => {
    const initial = FALLBACK_ORDER_STATUSES.find((s) => s.isInitial);
    const completed = FALLBACK_ORDER_STATUSES.find((s) => s.isCompleted);
    const eta = FALLBACK_ORDER_STATUSES.find((s) => s.triggersDeliveryEta);

    expect(initial?.name).toBe("Pendiente");
    expect(completed?.name).toBe("Entregado");
    expect(eta?.name).toBe("En camino");
    expect(FALLBACK_ORDER_STATUSES.every((s) => !s.isArchived)).toBe(true);
  });

  it("el flujo excluye cancelaciones y archivados", () => {
    const statuses = [
      makeStatus("Nuevo", { sortOrder: 0, isInitial: true }),
      makeStatus("En curso", { sortOrder: 1, triggersDeliveryEta: true }),
      makeStatus("Archivado", { sortOrder: 2, isArchived: true }),
      makeStatus("Cancelado", { sortOrder: 3, isCancellation: true }),
      makeStatus("Listo", { sortOrder: 2, isCompleted: true }),
    ];

    expect(getFlowEstados(statuses)).toEqual(["Nuevo", "En curso", "Listo"]);
    expect(getDeliveryEtaEstados(statuses)).toEqual(["En curso"]);
  });

  it("encuentra el estado ETA configurado aunque se haya renombrado", () => {
    const statuses = [
      makeStatus("Recibido", { sortOrder: 0, isInitial: true, transitions: ["En reparto"] }),
      makeStatus("En reparto", {
        sortOrder: 1,
        triggersDeliveryEta: true,
        transitions: ["Entregado"],
      }),
      makeStatus("Entregado", { sortOrder: 2, isCompleted: true, isTerminal: true }),
    ];

    expect(getDeliveryEtaEstados(statuses)).toEqual(["En reparto"]);
    expect(getFlowEstados(statuses)).toEqual(["Recibido", "En reparto", "Entregado"]);
  });
});
