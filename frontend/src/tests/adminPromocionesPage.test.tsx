import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import AdminPromocionesPage from "../pages/admin/AdminPromocionesPage";
import { useModal } from "../context/ModalContext";
import {
  useDeletePromotion,
  usePromotions,
  useUpdatePromotion,
} from "../services/promotions";
import type { Promotion } from "../types/promotion";

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "1", rol: "administrador" } }),
}));

vi.mock("../context/ModalContext", () => ({ useModal: vi.fn() }));
vi.mock("../services/branches", () => ({
  useBranches: vi.fn(() => ({ data: { data: [] } })),
}));
vi.mock("../services/promotions", () => ({
  usePromotions: vi.fn(),
  useDeletePromotion: vi.fn(),
  useUpdatePromotion: vi.fn(),
}));

const mockedUseModal = vi.mocked(useModal);
const mockedUsePromotions = vi.mocked(usePromotions);
const mockedUseDeletePromotion = vi.mocked(useDeletePromotion);
const mockedUseUpdatePromotion = vi.mocked(useUpdatePromotion);

const activePromotion: Promotion = {
  id: "promo-active",
  name: "2x1 Doble Chegusan",
  type: "two_for_one",
  description: "Llevás dos y pagás uno.",
  discountPercent: null,
  validDays: [2, 4],
  startTime: "19:00",
  endTime: "23:00",
  imageUrl: null,
  isActive: true,
  branchId: null,
  branch: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const inactivePromotion: Promotion = {
  ...activePromotion,
  id: "promo-inactive",
  name: "Happy Hour Bebidas",
  type: "happy_hour",
  isActive: false,
};

const updateMutate = vi.fn();
const confirmMock = vi.fn();

function setup(promotions: Promotion[] = [activePromotion, inactivePromotion]) {
  mockedUseModal.mockReturnValue({
    confirm: confirmMock,
    alert: vi.fn(),
  } as never);
  mockedUsePromotions.mockReturnValue({
    data: {
      data: promotions,
      pagination: { page: 1, limit: 12, total: promotions.length, totalPages: 1 },
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  } as never);
  mockedUseDeletePromotion.mockReturnValue({ mutate: vi.fn() } as never);
  mockedUseUpdatePromotion.mockReturnValue({ mutate: updateMutate } as never);

  render(
    <MemoryRouter>
      <AdminPromocionesPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  confirmMock.mockResolvedValue(true);
});

describe("AdminPromocionesPage — activar/desactivar desde el kebab", () => {
  it("ofrece Desactivar en una promoción activa", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: "Acciones de 2x1 Doble Chegusan" }),
    );

    expect(
      screen.getByRole("menuitem", { name: "Desactivar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: "Activar" }),
    ).not.toBeInTheDocument();
  });

  it("ofrece Activar en una promoción inactiva", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: "Acciones de Happy Hour Bebidas" }),
    );

    expect(
      screen.getByRole("menuitem", { name: "Activar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: "Desactivar" }),
    ).not.toBeInTheDocument();
  });

  it("desactivar pide confirmación y manda isActive: false", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: "Acciones de 2x1 Doble Chegusan" }),
    );
    await user.click(screen.getByRole("menuitem", { name: "Desactivar" }));

    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(updateMutate).toHaveBeenCalledWith(
      { id: "promo-active", isActive: false },
      expect.anything(),
    );
  });

  it("activar no pide confirmación y manda isActive: true", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: "Acciones de Happy Hour Bebidas" }),
    );
    await user.click(screen.getByRole("menuitem", { name: "Activar" }));

    expect(confirmMock).not.toHaveBeenCalled();
    expect(updateMutate).toHaveBeenCalledWith(
      { id: "promo-inactive", isActive: true },
      expect.anything(),
    );
  });
});
