import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminPromocionFormPage from "../pages/admin/AdminPromocionFormPage";
import { useProducts } from "../services/products";
import {
  usePromotion,
  useCreatePromotion,
  useUpdatePromotion,
} from "../services/promotions";
import type { Product } from "../types/product";
import type { Promotion } from "../types/promotion";
import { ApiError } from "../services/api";

vi.mock("../services/products", () => ({
  useProducts: vi.fn(),
}));

vi.mock("../services/promotions", () => ({
  usePromotion: vi.fn(),
  useCreatePromotion: vi.fn(),
  useUpdatePromotion: vi.fn(),
}));

vi.mock("../services/branches", () => ({
  useBranches: vi.fn(() => ({ data: { data: [] } })),
}));

const mockedUseProducts = vi.mocked(useProducts);
const mockedUsePromotion = vi.mocked(usePromotion);
const mockedUseCreatePromotion = vi.mocked(useCreatePromotion);
const mockedUseUpdatePromotion = vi.mocked(useUpdatePromotion);

const products: Product[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    categoryId: "c1",
    name: "Pizza Muzzarella",
    description: null,
    price: 6800,
    imageUrl: "https://images.unsplash.com/photo-1568909344668-6f14a07b56a0?auto=format&fit=crop&w=700&q=80",
    stock: 10,
    isAvailable: true,
    isFeatured: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    category: { id: "c1", name: "Pizzas" },
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    categoryId: "c2",
    name: "Coca-Cola 500ml",
    description: null,
    price: 1800,
    imageUrl: "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=700&q=80",
    stock: 10,
    isAvailable: true,
    isFeatured: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    category: { id: "c2", name: "Bebidas" },
  },
];

const existingOff15: Promotion = {
  id: "promo-off15",
  name: "Jueves 15",
  type: "off_15",
  description: null,
  discountPercent: 15,
  validDays: [4],
  startTime: "12:00:00",
  endTime: "23:00:00",
  imageUrl: null,
  isActive: true,
  branchId: null,
  products: [products[0]],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function mockProductsReturn() {
  mockedUseProducts.mockReturnValue({
    data: {
      pages: [
        {
          data: products,
          pagination: { page: 1, limit: 12, total: 2, totalPages: 1 },
        },
      ],
      pageParams: [1],
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  } as never);
}

function renderForm(path: string) {
  return render(
    <React.StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/admin/promociones/nuevo"
            element={<AdminPromocionFormPage />}
          />
          <Route
            path="/admin/promociones/:id/editar"
            element={<AdminPromocionFormPage />}
          />
        </Routes>
      </MemoryRouter>
    </React.StrictMode>,
  );
}

beforeEach(() => {
  mockProductsReturn();
  mockedUseCreatePromotion.mockReturnValue({
    mutateAsync: vi.fn(),
    isPending: false,
  } as never);
  mockedUseUpdatePromotion.mockReturnValue({
    mutateAsync: vi.fn(),
    isPending: false,
  } as never);
});

describe("AdminPromocionFormPage — bug de campos que se borran", () => {
  it("al seleccionar un producto (editar off_15) el nombre y el tipo no se borran", async () => {
    const user = userEvent.setup();
    mockedUsePromotion.mockReturnValue({
      data: existingOff15,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    renderForm(`/admin/promociones/${existingOff15.id}/editar`);

    const nameInput = (await screen.findByLabelText(
      /Nombre de la promoción/i,
    )) as HTMLInputElement;
    await waitFor(() => expect(nameInput.value).toBe("Jueves 15"));
    expect(screen.getByRole("button", { name: /15% OFF/i })).toBeTruthy();

    await user.clear(nameInput);
    await user.type(nameInput, "Jueves 15 super");

    await user.click(screen.getByRole("checkbox", { name: /Coca-Cola/i }));

    expect(nameInput.value).toBe("Jueves 15 super");
    expect(screen.getByRole("button", { name: /15% OFF/i })).toBeTruthy();
  });

  it("al seleccionar un producto (crear off_15) el nombre y el tipo no se borran", async () => {
    const user = userEvent.setup();
    mockedUsePromotion.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    renderForm("/admin/promociones/nuevo");

    const nameInput = (await screen.findByLabelText(
      /Nombre de la promoción/i,
    )) as HTMLInputElement;

    await user.type(nameInput, "Súper viernes");
    await user.click(screen.getByRole("button", { name: /2x1/i }));
    await user.click(screen.getByRole("option", { name: /15% OFF/i }));

    expect(screen.getByRole("button", { name: /15% OFF/i })).toBeTruthy();

    await user.click(screen.getByRole("checkbox", { name: /Pizza Muzzarella/i }));

    expect(nameInput.value).toBe("Súper viernes");
    expect(screen.getByRole("button", { name: /15% OFF/i })).toBeTruthy();
  });

  it("al fallar la validación del servidor, el scroll apunta al campo con error (data-field-error), no a un elemento border-brand", async () => {
    const user = userEvent.setup();
    mockedUsePromotion.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);
    mockedUseCreatePromotion.mockReturnValue({
      mutateAsync: vi
        .fn()
        .mockRejectedValue(
          new ApiError("VALIDATION_ERROR", "Por favor, revisá los campos marcados en rojo.", 400, [
            { field: "validDays", message: "Seleccioná al menos un día" },
          ]),
        ),
      isPending: false,
    } as never);

    if (!Element.prototype.scrollIntoView) {
      (Element.prototype as { scrollIntoView?: () => void }).scrollIntoView =
        () => {};
    }
    const scrollSpy = vi.spyOn(Element.prototype, "scrollIntoView");

    renderForm("/admin/promociones/nuevo");

    const nameInput = (await screen.findByLabelText(
      /Nombre de la promoción/i,
    )) as HTMLInputElement;

    await user.type(nameInput, "Súper viernes");
    await user.click(screen.getByRole("button", { name: /Lunes/i }));
    await user.click(
      screen.getByRole("checkbox", { name: /Pizza Muzzarella/i }),
    );

    await user.click(screen.getByRole("button", { name: /Crear promoción/i }));

    await waitFor(() => expect(scrollSpy).toHaveBeenCalled(), { timeout: 3000 });

    const target = scrollSpy.mock.instances[0] as HTMLElement;
    expect(target).toBeTruthy();
    expect(target.hasAttribute("data-field-error")).toBe(true);
    expect(target.textContent).toMatch(/Seleccioná al menos un día/i);
  });
});