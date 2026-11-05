import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import AdminParametrosPage from "../pages/admin/AdminParametrosPage";
import { useModal } from "../context/ModalContext";

vi.mock("../context/ModalContext", () => ({
  useModal: vi.fn(),
}));

const mockSettingsData = {
  deliveryBaseCost: 500,
  freeDeliveryThreshold: 5000,
  minOrderAmount: 1500,
  maxOrderAmount: 80000,
  maxItemsPerOrder: 15,
  maxCoverageKm: 12,
  basePrepTimeMinutes: 15,
  storePaused: false,
  storePausedMessage: "En mantenimiento temporal",
  promotionStrategy: "BEST_BENEFIT" as const,
  maxOrderDiscountPercent: 40,
  birthdayDiscountEnabled: true,
  birthdayDiscountType: "percentage" as const,
  birthdayDiscountValue: 25,
  birthdayValidityDays: 5,
};

vi.mock("../services/settings", () => ({
  useAdminSettings: () => ({
    data: mockSettingsData,
    isLoading: false,
    error: null,
  }),
  useUpdateSettings: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}));

const mockedUseModal = vi.mocked(useModal);

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        {ui}
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("AdminParametrosPage", () => {
  beforeEach(() => {
    mockedUseModal.mockReturnValue({
      alert: vi.fn(),
      confirm: vi.fn(),
      openModal: vi.fn(),
      closeModal: vi.fn(),
    } as any);
  });

  it("renders page header and section selector correctly", () => {
    renderWithClient(<AdminParametrosPage />);

    expect(screen.getByText("Parámetros del Sistema")).toBeInTheDocument();
    const sectionSelect = screen.getByRole("button", {
      name: "Sección de configuración",
    });
    expect(sectionSelect).toHaveTextContent("Venta y Carrito");

    fireEvent.click(sectionSelect);
    expect(
      screen.getByRole("option", { name: /Logística y Cobertura/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: /Reglas de Promociones/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: /Beneficio de Cumpleaños/i }),
    ).toBeInTheDocument();
  });

  it("navigates through sections when selecting an option", () => {
    renderWithClient(<AdminParametrosPage />);

    const selectSection = (label: RegExp) => {
      fireEvent.click(
        screen.getByRole("button", { name: "Sección de configuración" }),
      );
      fireEvent.click(screen.getByRole("option", { name: label }));
    };

    // Default section is checkout: should see delivery cost
    expect(screen.getByText(/Costo Base de Envío/i)).toBeInTheDocument();

    // Select logistics
    selectSection(/Logística y Cobertura/i);
    expect(screen.getByText(/Radio Máximo de Cobertura/i)).toBeInTheDocument();
    expect(screen.getByText(/Pausar Tienda Temporalmente/i)).toBeInTheDocument();

    // Select promotions
    selectSection(/Reglas de Promociones/i);
    expect(screen.getByText(/Mayor Beneficio al Cliente/i)).toBeInTheDocument();
    expect(screen.getByText(/Tope Máximo de Descuento por Pedido/i)).toBeInTheDocument();

    // Select birthday
    selectSection(/Beneficio de Cumpleaños/i);
    expect(screen.getByText(/Activar Beneficio de Cumpleaños/i)).toBeInTheDocument();
    expect(screen.getByText(/Fidelización por Cumpleaños/i)).toBeInTheDocument();
  });
});
