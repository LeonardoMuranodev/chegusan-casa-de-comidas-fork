import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import AdminUsuariosPage from "../pages/admin/AdminUsuariosPage";
import { useAuth } from "../context/AuthContext";
import { useModal } from "../context/ModalContext";
import { useRoles, useSetUserActive, useUsers } from "../services/admin";

vi.mock("../context/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("../context/ModalContext", () => ({ useModal: vi.fn() }));
vi.mock("../services/admin", () => ({
  useUsers: vi.fn(),
  useRoles: vi.fn(),
  useSetUserActive: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);
const mockedUseModal = vi.mocked(useModal);
const mockedUseUsers = vi.mocked(useUsers);
const mockedUseRoles = vi.mocked(useRoles);
const mockedUseSetUserActive = vi.mocked(useSetUserActive);

const adminUser = {
  id: "admin-1",
  first_name: "Admin",
  last_name: "Desarrollador",
  phone: "1145678900",
  email: "admin@chegusan.ar",
  roleId: "role-admin",
  branchId: null,
  isActive: true,
  address: null,
  birth_date: "1990-01-01",
  bio: null,
  avatar_url: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  role: { id: "role-admin", name: "administrador", createdAt: "", updatedAt: "" },
};

const otherUser = {
  ...adminUser,
  id: "user-2",
  first_name: "Rodri",
  last_name: "Leonel",
  email: "rodri@gmail.com",
  roleId: "role-user",
  role: { id: "role-user", name: "usuario", createdAt: "", updatedAt: "" },
};

function setup() {
  mockedUseAuth.mockReturnValue({
    user: { id: "admin-1", rol: "administrador" },
  } as never);
  mockedUseModal.mockReturnValue({
    confirm: vi.fn().mockResolvedValue(true),
    alert: vi.fn(),
  } as never);
  mockedUseUsers.mockReturnValue({
    data: {
      data: [adminUser, otherUser],
      pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  } as never);
  mockedUseRoles.mockReturnValue({ data: [] } as never);
  mockedUseSetUserActive.mockReturnValue({
    mutate: vi.fn(),
    isPending: false,
  } as never);

  render(
    <MemoryRouter>
      <AdminUsuariosPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AdminUsuariosPage — acciones del propio usuario", () => {
  it("muestra Editar hacia /admin/profile y no permite desactivarse", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", {
        name: "Acciones de Admin Desarrollador",
      }),
    );

    const edit = screen.getByRole("menuitem", { name: "Editar" });
    expect(edit).toHaveAttribute("href", "/admin/profile");
    expect(
      screen.queryByRole("menuitem", { name: "Desactivar" }),
    ).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
  });

  it("mantiene Desactivar para los demás usuarios", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: "Acciones de Rodri Leonel" }),
    );

    expect(
      screen.getByRole("menuitem", { name: "Desactivar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: "Editar" }),
    ).not.toBeInTheDocument();
  });

  it("muestra el badge de Admin Regional y el nombre de la sucursal asignada", () => {
    const regionalAdminUser = {
      ...adminUser,
      id: "user-3",
      first_name: "Carlos",
      last_name: "Regional",
      email: "carlos@chegusan.ar",
      roleId: "role-reg",
      branchId: "b-1",
      branch: { id: "b-1", name: "Sucursal Centro" },
      role: { id: "role-reg", name: "administrador regional", createdAt: "", updatedAt: "" },
    };

    mockedUseAuth.mockReturnValue({
      user: { id: "admin-1", rol: "administrador" },
    } as never);
    mockedUseModal.mockReturnValue({
      confirm: vi.fn().mockResolvedValue(true),
      alert: vi.fn(),
    } as never);
    mockedUseUsers.mockReturnValue({
      data: {
        data: [regionalAdminUser],
        pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);
    mockedUseRoles.mockReturnValue({ data: [] } as never);
    mockedUseSetUserActive.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as never);

    render(
      <MemoryRouter>
        <AdminUsuariosPage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Admin Regional")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument();
  });
});
