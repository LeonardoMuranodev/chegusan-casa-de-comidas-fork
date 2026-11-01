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

  it("renders page header and tabs correctly", () => {
    renderWithClient(<AdminParametrosPage />);

    expect(screen.getByText("Parámetros del Sistema")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Venta y Carrito/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Logística/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Promociones/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Cumpleaños/i })).toBeInTheDocument();
  });

  it("navigates through tabs when clicked", () => {
    renderWithClient(<AdminParametrosPage />);

    // Default tab is checkout: should see delivery cost
    expect(screen.getByText(/Costo Base de Envío/i)).toBeInTheDocument();

    // Click logistics tab
    fireEvent.click(screen.getByRole("tab", { name: /Logística/i }));
    expect(screen.getByText(/Radio Máximo de Cobertura/i)).toBeInTheDocument();
    expect(screen.getByText(/Pausar Tienda Temporalmente/i)).toBeInTheDocument();

    // Click promotions tab
    fireEvent.click(screen.getByRole("tab", { name: /Promociones/i }));
    expect(screen.getByText(/Mayor Beneficio al Cliente/i)).toBeInTheDocument();
    expect(screen.getByText(/Tope Máximo de Descuento por Pedido/i)).toBeInTheDocument();

    // Click birthday tab
    fireEvent.click(screen.getByRole("tab", { name: /Cumpleaños/i }));
    expect(screen.getByText(/Activar Beneficio de Cumpleaños/i)).toBeInTheDocument();
    expect(screen.getByText(/Fidelización por Cumpleaños/i)).toBeInTheDocument();
  });
});
