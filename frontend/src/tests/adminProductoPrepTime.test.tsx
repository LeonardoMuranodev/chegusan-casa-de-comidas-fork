import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminProductoFormPage from "../pages/admin/AdminProductoFormPage";
import AdminProductosPage from "../pages/admin/AdminProductosPage";
import { productFormSchema } from "../schemas/adminProducto.schemas";
import {
  useAdminProduct,
  useAdminProducts,
  useCreateProduct,
  useSetProductAvailability,
  useUpdateProduct,
  useUpdateProductOptions,
} from "../services/adminProducts";
import { useCategories } from "../services/categories";
import { useIngredients } from "../services/ingredients";
import { useBranches } from "../services/branches";
import { useModal } from "../context/ModalContext";
import type { Product } from "../types/product";

vi.mock("../services/adminProducts", () => ({
  useAdminProduct: vi.fn(),
  useAdminProducts: vi.fn(),
  useCreateProduct: vi.fn(),
  useUpdateProduct: vi.fn(),
  useUpdateProductOptions: vi.fn(),
  useSetProductAvailability: vi.fn(),
}));

vi.mock("../services/categories", () => ({
  useCategories: vi.fn(),
}));

vi.mock("../services/ingredients", () => ({
  useIngredients: vi.fn(),
}));

vi.mock("../services/branches", () => ({
  useBranches: vi.fn(),
}));

vi.mock("../context/ModalContext", () => ({
  useModal: vi.fn(),
}));

const mockedUseAdminProduct = vi.mocked(useAdminProduct);
const mockedUseAdminProducts = vi.mocked(useAdminProducts);
const mockedUseCreateProduct = vi.mocked(useCreateProduct);
const mockedUseUpdateProduct = vi.mocked(useUpdateProduct);
const mockedUseUpdateProductOptions = vi.mocked(useUpdateProductOptions);
const mockedUseSetAvailability = vi.mocked(useSetProductAvailability);
const mockedUseCategories = vi.mocked(useCategories);
const mockedUseIngredients = vi.mocked(useIngredients);
const mockedUseBranches = vi.mocked(useBranches);
const mockedUseModal = vi.mocked(useModal);

const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
const CATEGORY = { id: CATEGORY_ID, name: "Pizzas", isActive: true };
const INGREDIENT_ID = "22222222-2222-4222-8222-222222222222";
const INGREDIENT = {
  id: INGREDIENT_ID,
  name: "Muzzarella",
  unit: "feta",
  isActive: true,
  minStockAlertDefault: 5,
};
const BRANCH_ID = "33333333-3333-4333-8333-333333333333";
const BRANCH = {
  id: BRANCH_ID,
  name: "Centro",
  city: "CABA",
  street: "Av. Corrientes",
  number: "1000",
  postalCode: "1000",
  phone: "1140001000",
  imageUrl: "https://example.com/branch.png",
  latitude: null,
  longitude: null,
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function mockCategories() {
  mockedUseCategories.mockReturnValue({
    data: { data: [CATEGORY], pagination: { page: 1, limit: 100, total: 1, totalPages: 1 } },
  } as never);
}

function renderForm(path: string) {
  return render(
    <React.StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/productos/nuevo" element={<AdminProductoFormPage />} />
          <Route path="/admin/productos/:id/editar" element={<AdminProductoFormPage />} />
        </Routes>
      </MemoryRouter>
    </React.StrictMode>,
  );
}

function productFixture(overrides: Partial<Product> = {}): Product {
  return {
    id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
    categoryId: CATEGORY_ID,
    name: "Pizza Muzzarella",
    description: null,
    price: 6800,
    imageUrl: "https://example.com/pizza.jpg",
    stock: 10,
    prepTimeMinutes: 15,
    isAvailable: true,
    isFeatured: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    category: { id: CATEGORY_ID, name: "Pizzas" },
    recipe: [
      { ingredientId: INGREDIENT_ID, quantity: 1, sortOrder: 0 },
    ],
    branchProducts: [
      {
        id: "44444444-4444-4444-8444-444444444444",
        branchId: BRANCH_ID,
        stock: 0,
        minStockAlert: 5,
        isAvailable: true,
      },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockCategories();
  mockedUseIngredients.mockReturnValue({
    data: {
      data: [INGREDIENT],
      pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
    },
  } as never);
  mockedUseBranches.mockReturnValue({
    data: {
      data: [BRANCH],
      pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
    },
  } as never);
  mockedUseUpdateProductOptions.mockReturnValue({
    mutateAsync: vi.fn(),
    isPending: false,
  } as never);
  mockedUseModal.mockReturnValue({ confirm: vi.fn(), alert: vi.fn() } as never);
  mockedUseSetAvailability.mockReturnValue({ mutate: vi.fn(), isPending: false } as never);
});

describe("productFormSchema — prepTimeMinutes", () => {
  const base = {
    name: "Pizza",
    description: "Doble carne, cheddar",
    price: 1000,
    stock: 5,
    prepTimeMinutes: 10,
    categoryId: CATEGORY_ID,
    imageUrl: "https://example.com/pizza.jpg",
    isAvailable: true,
    isFeatured: false,
    recipe: [{ ingredientId: INGREDIENT_ID, quantity: 1 }],
    branchIds: [BRANCH_ID],
  };

  it("acepta descripción null (productos legacy sin descripción)", () => {
    const parsed = productFormSchema.safeParse({ ...base, description: null });
    expect(parsed.success).toBe(true);
  });

  it("acepta valores dentro del rango 1-60", () => {
    for (const prepTimeMinutes of [1, 10, 60]) {
      const parsed = productFormSchema.safeParse({ ...base, prepTimeMinutes });
      expect(parsed.success).toBe(true);
    }
  });

  it("convierte strings numéricos (inputs type=number)", () => {
    const parsed = productFormSchema.safeParse({ ...base, prepTimeMinutes: "15" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.prepTimeMinutes).toBe(15);
  });

  it("rechaza 0 y 61 con mensajes en español", () => {
    const low = productFormSchema.safeParse({ ...base, prepTimeMinutes: 0 });
    expect(low.success).toBe(false);
    if (!low.success) {
      expect(low.error.issues.map((i) => i.message)).toContain("Mínimo 1 minuto");
    }
    const high = productFormSchema.safeParse({ ...base, prepTimeMinutes: 61 });
    expect(high.success).toBe(false);
    if (!high.success) {
      expect(high.error.issues.map((i) => i.message)).toContain("Máximo 60 minutos");
    }
  });

  it("rechaza decimales", () => {
    const parsed = productFormSchema.safeParse({ ...base, prepTimeMinutes: 7.5 });
    expect(parsed.success).toBe(false);
  });
});

describe("AdminProductoFormPage — tiempo estimado de preparación", () => {
  it("crear: el campo existe y trae 10 min por defecto", async () => {
    mockedUseAdminProduct.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);
    mockedUseCreateProduct.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseUpdateProduct.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderForm("/admin/productos/nuevo");

    const prep = (await screen.findByLabelText(/Preparación/i)) as HTMLInputElement;
    expect(prep).toBeInTheDocument();
    await waitFor(() => expect(prep.value).toBe("10"));
  });

  it("crear: envía prepTimeMinutes como número", async () => {
    const user = userEvent.setup();
    const createSpy = vi.fn().mockResolvedValue({} as never);
    mockedUseAdminProduct.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);
    mockedUseCreateProduct.mockReturnValue({ mutateAsync: createSpy, isPending: false } as never);
    mockedUseUpdateProduct.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderForm("/admin/productos/nuevo");

    await user.type(screen.getByLabelText(/Nombre/), "Pizza Test");
    await user.type(screen.getByLabelText(/Precio/), "6800");
    const prep = screen.getByLabelText(/Preparación/i);
    await user.clear(prep);
    await user.type(prep, "25");
    await user.type(
      screen.getByPlaceholderText(/images\.unsplash\.com|example\.com/i),
      "https://example.com/pizza.jpg",
    );

    await user.click(screen.getByRole("button", { name: /Seleccioná categoría/i }));
    await user.click(await screen.findByRole("option", { name: "Pizzas" }));

    await user.click(
      screen.getByRole("button", { name: /Agregar ingrediente/i }),
    );

    await user.click(screen.getByRole("checkbox", { name: /Centro/i }));

    await user.click(screen.getByRole("button", { name: /Crear producto/i }));

    await waitFor(() => expect(createSpy).toHaveBeenCalledOnce());
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({ prepTimeMinutes: 25 }),
    );
  });

  it("crear: muestra error y no envía con 0 minutos", async () => {
    const user = userEvent.setup();
    const createSpy = vi.fn().mockResolvedValue({} as never);
    mockedUseAdminProduct.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);
    mockedUseCreateProduct.mockReturnValue({ mutateAsync: createSpy, isPending: false } as never);
    mockedUseUpdateProduct.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderForm("/admin/productos/nuevo");

    const prep = await screen.findByLabelText(/Preparación/i);
    await user.clear(prep);
    await user.type(prep, "0");
    await user.click(screen.getByRole("button", { name: /Crear producto/i }));

    expect(await screen.findByText(/Mínimo 1 minuto/i)).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("editar: precarga el valor existente y lo envía al guardar", async () => {
    const user = userEvent.setup();
    const existing = productFixture({ prepTimeMinutes: 22 });
    const updateSpy = vi.fn().mockResolvedValue({} as never);
    mockedUseAdminProduct.mockReturnValue({
      data: existing,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);
    mockedUseCreateProduct.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseUpdateProduct.mockReturnValue({ mutateAsync: updateSpy, isPending: false } as never);

    renderForm(`/admin/productos/${existing.id}/editar`);

    const prep = (await screen.findByLabelText(/Preparación/i)) as HTMLInputElement;
    await waitFor(() => expect(prep.value).toBe("22"));

    await user.clear(prep);
    await user.type(prep, "30");
    await user.click(screen.getByRole("button", { name: /Guardar cambios/i }));

    await waitFor(() => expect(updateSpy).toHaveBeenCalledOnce());
    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ id: existing.id, prepTimeMinutes: 30 }),
    );
  });
});

describe("AdminProductosPage — columna de preparación", () => {
  it("muestra el tiempo de cada producto y '—' cuando falta", () => {
    const withPrep = productFixture({ id: "p1", name: "Pizza Muzzarella", prepTimeMinutes: 15 });
    // Sin prepTimeMinutes: producto legacy.
    const { prepTimeMinutes: _omitted, ...legacy } = productFixture({
      id: "p2",
      name: "Empanada de carne",
      category: { id: CATEGORY_ID, name: "Empanadas" },
    });
    void _omitted;
    const legacyProduct = legacy as Product;

    mockedUseAdminProducts.mockReturnValue({
      data: {
        data: [withPrep, legacyProduct],
        pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    render(
      <MemoryRouter initialEntries={["/admin/productos"]}>
        <AdminProductosPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("columnheader", { name: "Prep." })).toBeInTheDocument();
    expect(screen.getByText("15 min")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    const legacyRow = rows.find((row) => within(row).queryByText("Empanada de carne"));
    expect(legacyRow).toBeTruthy();
    expect(within(legacyRow as HTMLElement).getByText("—")).toBeInTheDocument();
  });
});
