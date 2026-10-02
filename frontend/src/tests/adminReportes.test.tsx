import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import BestSellingChart from "../components/admin/dashboard/BestSellingChart";
import LeastSellingChart from "../components/admin/dashboard/LeastSellingChart";
import { DASHBOARD_TABS } from "../components/admin/dashboard/dashboardTabs";
import { buildUnitsRankingRows } from "../components/admin/dashboard/unitsRankingShared";
import {
  useBestSellingProducts,
  useLeastSellingProducts,
} from "../services/reports";
import type { ProductUnitsDto } from "../types/report";

vi.mock("../services/reports", () => ({
  useBestSellingProducts: vi.fn(),
  useLeastSellingProducts: vi.fn(),
}));

const mockedBest = vi.mocked(useBestSellingProducts);
const mockedLeast = vi.mocked(useLeastSellingProducts);

const row = (overrides: Partial<ProductUnitsDto> = {}): ProductUnitsDto => ({
  productId: "p1",
  name: "Pizza Test",
  unitsSold: 10,
  revenue: 10000,
  isDeleted: false,
  ...overrides,
});

/**
 * Recharts no renderiza nada medible en jsdom (ResponsiveContainer mide a 0),
 * asi que las aserciones de grafico van sobre el servicio mockeado y sobre la
 * normalizacion de filas. Lo que se verifica aca es la logica de presentacion,
 * no el SVG.
 */
function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const emptyResult = { data: undefined, isLoading: false } as never;

describe("pestañas de Reportes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedBest.mockReturnValue(emptyResult);
    mockedLeast.mockReturnValue(emptyResult);
  });

  it("registra las pestañas de más y menos vendidos", () => {
    const ids = DASHBOARD_TABS.map((tab) => tab.id);

    expect(ids).toContain("mas-vendidos");
    expect(ids).toContain("menos-vendidos");
  });

  it("no borra la pestaña de mayor facturación, que ordena por plata", () => {
    // Las tres conviven: facturación y unidades son preguntas distintas.
    const labels = DASHBOARD_TABS.map((tab) => tab.label);

    expect(labels).toContain("Mayor facturación");
    expect(labels).toContain("Más vendidos");
    expect(labels).toContain("Menos vendidos");
  });

  it("no altera el orden de las pestañas existentes", () => {
    expect(DASHBOARD_TABS.slice(0, 3).map((tab) => tab.id)).toEqual([
      "stock-bajo",
      "sin-stock",
      "top-facturacion",
    ]);
  });
});

describe("normalización de filas del ranking", () => {
  it("conserva el nombre completo aunque el eje lo trunque", () => {
    const largo = "Pizza con todos los ingredientes de la casa";
    const [fila] = buildUnitsRankingRows([row({ name: largo })]);

    expect(fila.name.length).toBeLessThan(largo.length);
    expect(fila.name).toContain("…");
    expect(fila.fullName).toBe(largo);
  });

  it("marca los productos con borrado lógico en el eje", () => {
    const [fila] = buildUnitsRankingRows([row({ isDeleted: true })]);

    expect(fila.name).toContain("(dado de baja)");
    expect(fila.isDeleted).toBe(true);
  });

  it("no marca los productos activos", () => {
    const [fila] = buildUnitsRankingRows([row({ isDeleted: false })]);

    expect(fila.name).not.toContain("dado de baja");
  });

  it("mantiene las unidades de un producto dado de baja: tiene ventas históricas", () => {
    const [fila] = buildUnitsRankingRows([
      row({ isDeleted: true, unitsSold: 7 }),
    ]);

    expect(fila.unitsSold).toBe(7);
  });

  it("devuelve un arreglo vacío cuando la consulta no trae datos", () => {
    expect(buildUnitsRankingRows(undefined)).toEqual([]);
    expect(buildUnitsRankingRows([])).toEqual([]);
  });

  it("no toca el orden: el backend ya viene ordenado", () => {
    const filas = buildUnitsRankingRows([
      row({ name: "C", unitsSold: 3 }),
      row({ name: "A", unitsSold: 30 }),
      row({ name: "B", unitsSold: 10 }),
    ]);

    expect(filas.map((f) => f.unitsSold)).toEqual([3, 30, 10]);
  });
});

describe("BestSellingChart", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedBest.mockReturnValue(emptyResult);
  });

  it("explica que ordena por unidades y no por facturación", () => {
    // El texto descriptivo largo solo aparece cuando hay filas: con datos
    // vacios la pantalla muestra el mensaje de "no hay ventas".
    mockedBest.mockReturnValue({
      data: [row({ name: "Pizza", unitsSold: 5 })],
      isLoading: false,
    } as never);

    renderWithQuery(<BestSellingChart />);

    expect(
      screen.getByText(/unidades vendidas/i, { exact: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no es lo mismo que la facturación/i, { exact: false }),
    ).toBeInTheDocument();
  });

  it("avisa cuando no hay ventas", () => {
    renderWithQuery(<BestSellingChart />);

    expect(screen.getByText(/todavía no hay ventas/i)).toBeInTheDocument();
  });

  it("usa el hook del reporte de más vendidos", () => {
    renderWithQuery(<BestSellingChart />);

    expect(mockedBest).toHaveBeenCalled();
    expect(mockedLeast).not.toHaveBeenCalled();
  });
});

describe("LeastSellingChart", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedLeast.mockReturnValue(emptyResult);
  });

  it("aclara que los productos nunca vendidos aparecen con 0", () => {
    mockedLeast.mockReturnValue({
      data: [row({ name: "Nunca vendido", unitsSold: 0 })],
      isLoading: false,
    } as never);

    renderWithQuery(<LeastSellingChart />);

    // El texto largo se parte en varias lineas del DOM, asi que se busca la
    // frase completa con un matcher flexible en vez de un texto exacto.
    expect(
      screen.getByText(/nunca se vendieron aparecen con 0/i, { exact: false }),
    ).toBeInTheDocument();
  });

  it("usa el hook del reporte de menos vendidos", () => {
    renderWithQuery(<LeastSellingChart />);

    expect(mockedLeast).toHaveBeenCalled();
    expect(mockedBest).not.toHaveBeenCalled();
  });
});
