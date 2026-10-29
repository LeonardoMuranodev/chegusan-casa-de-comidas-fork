import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import AdminProfilePage from "../pages/admin/AdminProfilePage";
import { useAuth } from "../context/AuthContext";
import * as authService from "../services/auth";

vi.mock("../context/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("../services/auth", () => ({ updateProfile: vi.fn() }));

const mockedUseAuth = vi.mocked(useAuth);
const mockedUpdateProfile = vi.mocked(authService.updateProfile);

const baseUser = {
  id: "admin-1",
  first_name: "Admin",
  last_name: "Desarrollador",
  email: "admin@chegusan.ar",
  rol: "administrador",
  phone: "1145678900",
  birth_date: "1990-01-01",
  bio: "Bio de admin",
  avatar_url: "https://example.com/avatar.jpg",
};

function setup() {
  const updateUser = vi.fn();
  mockedUseAuth.mockReturnValue({
    user: baseUser,
    updateUser,
  } as never);

  render(
    <MemoryRouter>
      <AdminProfilePage />
    </MemoryRouter>,
  );

  return { updateUser };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AdminProfilePage", () => {
  it("precarga los datos de la cuenta y muestra email/rol de solo lectura", () => {
    setup();

    expect(screen.getByDisplayValue("Admin")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Desarrollador")).toBeInTheDocument();
    expect(screen.getByDisplayValue("1145678900")).toBeInTheDocument();
    expect(screen.getByDisplayValue("1990-01-01")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Bio de admin")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("https://example.com/avatar.jpg"),
    ).toBeInTheDocument();

    const email = screen.getByDisplayValue("admin@chegusan.ar");
    expect(email).toHaveAttribute("readonly");
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("guarda los datos personales y actualiza el usuario de la sesión", async () => {
    const updatedUser = { ...baseUser, first_name: "Admin Editado" };
    mockedUpdateProfile.mockResolvedValue(updatedUser as never);
    const { updateUser } = setup();
    const user = userEvent.setup();

    const nameInput = screen.getByDisplayValue("Admin");
    await user.clear(nameInput);
    await user.type(nameInput, "Admin Editado");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(mockedUpdateProfile).toHaveBeenCalledOnce());
    expect(mockedUpdateProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        first_name: "Admin Editado",
        last_name: "Desarrollador",
        phone: "1145678900",
      }),
    );
    expect(updateUser).toHaveBeenCalledWith(updatedUser);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Datos actualizados correctamente.",
    );
  });

  it("vuelve a usuarios con el botón Cancelar", () => {
    setup();

    expect(screen.getByRole("link", { name: "Cancelar" })).toHaveAttribute(
      "href",
      "/admin/usuarios",
    );
  });
});
