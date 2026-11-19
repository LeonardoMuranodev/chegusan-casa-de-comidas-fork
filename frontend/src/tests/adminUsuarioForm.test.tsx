import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import AdminUsuarioFormPage from "../pages/admin/AdminUsuarioFormPage";
import { useCreateUser, useRoles } from "../services/admin";
import { useBranches } from "../services/branches";

vi.mock("../services/admin", () => ({
  useCreateUser: vi.fn(),
  useRoles: vi.fn(),
}));

vi.mock("../services/branches", () => ({
  useBranches: vi.fn(),
}));

vi.mock("../components/map/AddressMapField", () => ({
  default: () => <div data-testid="address-map" />,
}));

const mockedUseCreateUser = vi.mocked(useCreateUser);
const mockedUseRoles = vi.mocked(useRoles);
const mockedUseBranches = vi.mocked(useBranches);

function setup() {
  mockedUseCreateUser.mockReturnValue({
    mutateAsync: vi.fn(),
    isPending: false,
  } as never);
  mockedUseRoles.mockReturnValue({
    data: [
      { id: "role-reg", name: "administrador regional" },
      { id: "role-user", name: "usuario" },
    ],
  } as never);
  mockedUseBranches.mockReturnValue({
    data: {
      data: [
        {
          id: "branch-free",
          name: "Sucursal Libre",
          regionalAdminId: null,
        },
        {
          id: "branch-taken",
          name: "Sucursal Ocupada",
          regionalAdminId: "regional-1",
        },
      ],
      pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
    },
  } as never);

  render(
    <MemoryRouter>
      <AdminUsuarioFormPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AdminUsuarioFormPage — sucursales para administrador regional", () => {
  it("pide solo sucursales sin administrador regional", () => {
    setup();

    expect(mockedUseBranches).toHaveBeenCalledWith({
      limit: 100,
      isActive: true,
      withoutRegionalAdmin: true,
    });
  });

  it("muestra solo sucursales libres al elegir el rol regional", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Seleccionar rol" }));
    await user.click(
      screen.getByRole("option", { name: "Administrador Regional" }),
    );

    await user.click(
      screen.getByRole("button", { name: "Seleccionar sucursal" }),
    );

    expect(
      screen.getByRole("option", { name: "Sucursal Libre" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Sucursal Ocupada" }),
    ).not.toBeInTheDocument();
  });
});
