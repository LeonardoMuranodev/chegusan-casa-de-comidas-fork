import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import AdminSucursalFormPage from "../pages/admin/AdminSucursalFormPage";
import {
  useBranch,
  useBranches,
  useCreateBranch,
  useUpdateBranch,
} from "../services/branches";
import { useRoles, useUsers } from "../services/admin";

vi.mock("../services/branches", () => ({
  useBranch: vi.fn(),
  useBranches: vi.fn(),
  useCreateBranch: vi.fn(),
  useUpdateBranch: vi.fn(),
}));

vi.mock("../services/admin", () => ({
  useRoles: vi.fn(),
  useUsers: vi.fn(),
}));

vi.mock("../components/map/AddressMapField", () => ({ default: () => null }));
vi.mock("../components/map/leafletIcons", () => ({ branchIconActive: {} }));

const REGIONAL_ROLE_ID = "11111111-1111-4111-8111-111111111111";
const REGIONAL_ADMIN_ID = "22222222-2222-4222-8222-222222222222";
const ASSIGNED_ADMIN_ID = "33333333-3333-4333-8333-333333333333";
const ASSIGNED_BRANCH_ID = "44444444-4444-4444-8444-444444444444";

const createBranchMock = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  createBranchMock.mockResolvedValue({ id: "new-branch" });

  vi.mocked(useBranch).mockReturnValue({
    data: undefined,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  } as never);
  vi.mocked(useBranches).mockReturnValue({
    data: {
      data: [
        {
          id: ASSIGNED_BRANCH_ID,
          name: "Sucursal Norte",
        },
      ],
      pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
    },
  } as never);
  vi.mocked(useCreateBranch).mockReturnValue({
    mutateAsync: createBranchMock,
    isPending: false,
  } as never);
  vi.mocked(useUpdateBranch).mockReturnValue({
    mutateAsync: vi.fn(),
    isPending: false,
  } as never);
  vi.mocked(useRoles).mockReturnValue({
    data: [
      {
        id: REGIONAL_ROLE_ID,
        name: "administrador regional",
        createdAt: "",
        updatedAt: "",
      },
    ],
  } as never);
  vi.mocked(useUsers).mockReturnValue({
    data: {
      data: [
        {
          id: REGIONAL_ADMIN_ID,
          first_name: "Ana",
          last_name: "Regional",
          email: "ana@example.com",
          roleId: REGIONAL_ROLE_ID,
          branchId: null,
          isActive: true,
          role: {
            id: REGIONAL_ROLE_ID,
            name: "administrador regional",
            createdAt: "",
            updatedAt: "",
          },
        },
        {
          id: ASSIGNED_ADMIN_ID,
          first_name: "Luis",
          last_name: "Regional",
          email: "luis@example.com",
          roleId: REGIONAL_ROLE_ID,
          branchId: ASSIGNED_BRANCH_ID,
          isActive: true,
          role: {
            id: REGIONAL_ROLE_ID,
            name: "administrador regional",
            createdAt: "",
            updatedAt: "",
          },
        },
      ],
      pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
    },
    isLoading: false,
  } as never);
});

describe("AdminSucursalFormPage", () => {
  it("permite asignar un administrador regional al crear la sucursal", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AdminSucursalFormPage />
      </MemoryRouter>,
    );

    expect(useUsers).toHaveBeenCalledWith(
      expect.objectContaining({ roleId: REGIONAL_ROLE_ID, isActive: true }),
    );

    await user.type(screen.getByLabelText(/Nombre de la sucursal/i), "Sucursal Centro");
    await user.type(screen.getByLabelText(/Calle \*/i), "Av Corrientes");
    await user.type(screen.getByLabelText(/Número \*/i), "1234");
    await user.type(screen.getByLabelText(/Localidad\/Ciudad/i), "CABA");
    await user.type(screen.getByLabelText(/Código Postal/i), "C1043AAZ");
    await user.type(screen.getByLabelText(/Teléfono de contacto/i), "11-1234-5678");
    await user.type(
      screen.getByLabelText(/Imagen URL/i),
      "https://example.com/sucursal.png",
    );

    await user.click(screen.getByRole("button", { name: /sin asignar/i }));
    await user.click(await screen.findByRole("option", { name: /Ana Regional/i }));

    await user.click(screen.getByRole("button", { name: /Crear sucursal/i }));

    await waitFor(() => expect(createBranchMock).toHaveBeenCalledTimes(1));
    expect(createBranchMock.mock.calls[0][0]).toMatchObject({
      regionalAdminId: REGIONAL_ADMIN_ID,
    });
  });

  it("muestra también a los administradores regionales asignados a otra sucursal", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AdminSucursalFormPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: /sin asignar/i }));

    expect(
      await screen.findByRole("option", {
        name: /Luis Regional.*ya asignado a Sucursal Norte/i,
      }),
    ).toBeTruthy();
  });
});
