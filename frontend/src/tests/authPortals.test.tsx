import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import RequireGuest from '../components/guards/RequireGuest';
import SignInPage from '../pages/SignInPage';
import AdminSignInPage from '../pages/admin/AdminSignInPage';
import { useAuth } from '../context/AuthContext';
import * as authService from '../services/auth';
import { api } from '../services/api';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../services/auth', () => ({
  login: vi.fn(),
}));

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/api')>();
  return {
    ...actual,
    api: { post: vi.fn(() => Promise.resolve({ data: {} })) },
  };
});

type AuthMock = ReturnType<typeof useAuth>;

function mockAuth(overrides: Partial<AuthMock> = {}) {
  vi.mocked(useAuth).mockReturnValue({
    user: null,
    isAuthenticated: false,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    updateUser: vi.fn(),
    ...overrides,
  } as AuthMock);
}

describe('RequireGuest (portal admin /admin/login)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  function renderGuard() {
    return render(
      <MemoryRouter initialEntries={['/admin/login']}>
        <Routes>
          <Route
            path="/admin/login"
            element={
              <RequireGuest>
                <span>formulario</span>
              </RequireGuest>
            }
          />
          <Route path="/admin" element={<span>panel admin</span>} />
          <Route path="/" element={<span>tienda</span>} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it('deja pasar al invitado', () => {
    mockAuth();
    renderGuard();
    expect(screen.getByText('formulario')).toBeInTheDocument();
  });

  it('redirige al administrador autenticado a /admin', () => {
    mockAuth({
      user: { id: '1', first_name: 'A', email: 'a@a.com', rol: 'administrador' },
      isAuthenticated: true,
    });
    renderGuard();
    expect(screen.getByText('panel admin')).toBeInTheDocument();
    expect(screen.queryByText('formulario')).not.toBeInTheDocument();
  });

  it('redirige al administrador regional autenticado a /admin', () => {
    mockAuth({
      user: {
        id: '1',
        first_name: 'A',
        email: 'a@a.com',
        rol: 'administrador regional',
      },
      isAuthenticated: true,
    });
    renderGuard();
    expect(screen.getByText('panel admin')).toBeInTheDocument();
    expect(screen.queryByText('formulario')).not.toBeInTheDocument();
  });

  it('redirige al cliente autenticado a /', () => {
    mockAuth({
      user: { id: '1', first_name: 'C', email: 'c@c.com', rol: 'cliente' },
      isAuthenticated: true,
    });
    renderGuard();
    expect(screen.getByText('tienda')).toBeInTheDocument();
    expect(screen.queryByText('formulario')).not.toBeInTheDocument();
  });
});

describe('SignInPage por portal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  function renderSignIn(scope: 'customer' | 'admin') {
    return render(
      <MemoryRouter initialEntries={[scope === 'admin' ? '/admin/login' : '/login']}>
        <Routes>
          <Route path="/admin/login" element={<AdminSignInPage />} />
          <Route path="/login" element={<SignInPage />} />
          <Route path="/admin" element={<span>panel admin</span>} />
          <Route path="/" element={<span>tienda</span>} />
        </Routes>
      </MemoryRouter>,
    );
  }

  async function submit(email: string, password: string) {
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('juan@ejemplo.com'), email);
    await user.type(screen.getByPlaceholderText('••••••••'), password);
    await user.click(screen.getByRole('button', { name: /ingresar/i }));
  }

  it('rechaza a un cliente en el portal admin sin dejar sesión', async () => {
    const login = vi.fn();
    const logout = vi.fn();
    mockAuth({ login, logout });
    vi.mocked(authService.login).mockResolvedValue({
      id: '1',
      first_name: 'Juan',
      email: 'juan@mail.com',
      rol: 'usuario',
    } as any);

    renderSignIn('admin');
    await submit('juan@mail.com', 'Secret123');

    expect(await screen.findByText('Credenciales inválidas')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
    expect(logout).toHaveBeenCalled();
    expect(api.post).toHaveBeenCalledWith('/auth/logout');
  });

  it('acepta a un administrador en el portal admin', async () => {
    const login = vi.fn();
    mockAuth({ login });
    vi.mocked(authService.login).mockResolvedValue({
      id: '1',
      first_name: 'A',
      email: 'admin@mail.com',
      rol: 'administrador',
    } as any);

    renderSignIn('admin');
    await submit('admin@mail.com', 'Secret123');

    expect(await screen.findByText('panel admin')).toBeInTheDocument();
    expect(login).toHaveBeenCalled();
  });

  it('acepta a un administrador regional en el portal admin', async () => {
    const login = vi.fn();
    mockAuth({ login });
    vi.mocked(authService.login).mockResolvedValue({
      id: '1',
      first_name: 'R',
      email: 'regional@mail.com',
      rol: 'administrador regional',
    } as any);

    renderSignIn('admin');
    await submit('regional@mail.com', 'Secret123');

    expect(await screen.findByText('panel admin')).toBeInTheDocument();
    expect(login).toHaveBeenCalled();
  });

  it('rechaza a un administrador en el portal cliente', async () => {
    const login = vi.fn();
    mockAuth({ login });
    vi.mocked(authService.login).mockResolvedValue({
      id: '1',
      first_name: 'A',
      email: 'admin@mail.com',
      rol: 'administrador',
    } as any);

    renderSignIn('customer');
    await submit('admin@mail.com', 'Secret123');

    expect(await screen.findByText('Credenciales inválidas')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('oculta los links de cliente en el portal admin', () => {
    mockAuth();
    renderSignIn('admin');
    expect(screen.queryByText(/olvidaste tu contraseña/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/no tenés cuenta/i)).not.toBeInTheDocument();
  });

  it('muestra la identidad propia del portal admin', () => {
    mockAuth();
    renderSignIn('admin');

    expect(
      screen.getByRole('heading', { name: /ingresar al panel/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /panel central/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/acceso restringido/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/solo personal autorizado/i)).not.toBeInTheDocument();
    expect(screen.getByText(/volver a la tienda/i)).toBeInTheDocument();
  });

  it('mantiene el diseño de cliente en /login', () => {
    mockAuth();
    renderSignIn('customer');

    expect(
      screen.getByRole('heading', { name: /hola de nuevo/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/olvidaste tu contraseña/i)).toBeInTheDocument();
    expect(screen.getByText(/no tenés cuenta/i)).toBeInTheDocument();
    expect(screen.queryByText(/ingresar al panel/i)).not.toBeInTheDocument();
  });
});
