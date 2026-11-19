import { describe, it, expect, beforeEach, vi } from 'vitest';
import {render, screen} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import HeroVideo from '../components/home/HeroVideo';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Header from '../components/Header';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminHeader from '../components/admin/AdminHeader';
import RequireNoAdmin from '../components/guards/RequireNoAdmin';
import RequireCustomer from '../components/guards/RequireCustomer';
import GlobalAdminRoute from '../components/guards/GlobalAdminRoute';
import { useAuth } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { ModalProvider } from '../context/ModalContext';

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/AuthContext')>();
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

// Header y AdminHeader montan NotificationBell, que consulta con react-query.
// Sin provider, el render explota con "No QueryClient set".
function renderWithQuery(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

describe('componentes de homepage', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('Verifica que el navbar contenga los links escenciales', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    });

    render(
      <MemoryRouter>
        <CartProvider><ModalProvider>
          <Header />
        </ModalProvider></CartProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', {name: /inicio/i })).toBeVisible();
    expect(screen.getByRole('link', {name: /menú/i})).toBeVisible();
    expect(screen.getByRole('link', {name: /nosotros/i})).toBeVisible();

    expect(screen.getByRole('link', {name: /ingresar/i})).toBeVisible();

  });

  it('Verifica que el CTA del hero renderiza de forma correcta', () => {
    render(<MemoryRouter><HeroVideo/></MemoryRouter>)

    expect(screen.getByRole('link', {name: /pedir ahora/i })).toBeVisible();
    expect(screen.getByRole('link', {name: /sobre nosotros/i})).toBeVisible();

  });
});

describe('links con auth del navbar', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('verifica que la opcion de admin no sea accesible por un usuario cliente', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: '1',
        first_name: 'Juan',
        email: 'juan@mail.com',
        rol: 'cliente',
      },
      isAuthenticated: true,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    });

    renderWithQuery(
      <MemoryRouter>
        <CartProvider><ModalProvider>
          <Header />
        </ModalProvider></CartProvider>
      </MemoryRouter>
    );

    expect(screen.queryByRole('link', {name: /dashboard/i })).not.toBeInTheDocument();    
  });

  it('verifica que el sidebar de admin sea exclusivo del usuario administrador', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: '1',
        first_name: 'Juan',
        email: 'juan@mail.com',
        rol: 'administrador',
      },
      isAuthenticated: true,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    });

    render(
      <MemoryRouter>
        <CartProvider><ModalProvider>
          <AdminSidebar open onClose={vi.fn()} />
        </ModalProvider></CartProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', {name: /dashboard/i })).toBeInTheDocument();    
    expect(screen.getByRole('link', {name: /dashboard/i})).toBeVisible();
    expect(screen.getByRole('link', {name: /usuarios/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', {name: /^inicio$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', {name: /menú/i })).not.toBeInTheDocument();
  });

});

describe('separación de vistas por rol', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  function mockUser(rol: string, authenticated = true) {
    vi.mocked(useAuth).mockReturnValue({
      user: authenticated
        ? { id: '1', first_name: 'Juan', email: 'juan@mail.com', rol }
        : null,
      isAuthenticated: authenticated,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    } as any);
  }

  function renderAdminSidebar() {
    render(
      <MemoryRouter>
        <CartProvider><ModalProvider>
            <AdminSidebar open onClose={vi.fn()} />
          </ModalProvider></CartProvider>
      </MemoryRouter>
    );
  }

  function renderStoreHeader() {
    renderWithQuery(
      <MemoryRouter>
        <CartProvider><ModalProvider>
            <Header />
          </ModalProvider></CartProvider>
      </MemoryRouter>
    );
  }

  it('el header de usuarios nunca muestra links de administración', () => {
    mockUser('administrador');
    renderStoreHeader();

    expect(screen.getByRole('link', { name: /^inicio$/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /dashboard/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /usuarios/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /promociones/i })).not.toBeInTheDocument();
  });

  it('el sidebar admin muestra los links de administración y oculta la tienda', () => {
    mockUser('administrador');
    renderAdminSidebar();

    expect(screen.getByRole('link', { name: /usuarios/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /promociones/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /productos/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /reclamos/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^inicio$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /menú/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /nosotros/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /mi perfil/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /carrito/i })).not.toBeInTheDocument();
  });

  it('el sidebar del administrador regional oculta las secciones globales', () => {
    mockUser('administrador regional');
    renderAdminSidebar();

    expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /pedidos/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /reclamos/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /stock/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /productos/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /cupones/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /usuarios/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /sucursales/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /estados de pedido/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /parámetros/i })).not.toBeInTheDocument();
  });

  it('GlobalAdminRoute expulsa al administrador regional hacia /admin', () => {
    mockUser('administrador regional');
    render(
      <MemoryRouter initialEntries={['/admin/usuarios']}>
        <Routes>
          <Route
            path="/admin/usuarios"
            element={
              <GlobalAdminRoute>
                <span>usuarios</span>
              </GlobalAdminRoute>
            }
          />
          <Route path="/admin" element={<span>panel admin</span>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('panel admin')).toBeInTheDocument();
    expect(screen.queryByText('usuarios')).not.toBeInTheDocument();
  });

  it('el topbar admin muestra el logo centrado y el botón de menú', () => {
    mockUser('administrador');
    renderWithQuery(
      <MemoryRouter initialEntries={['/admin/productos']}>
        <CartProvider><ModalProvider>
          <AdminHeader onMenu={vi.fn()} />
        </ModalProvider></CartProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /che, gusán!/i })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('button', { name: /abrir menú/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /menú/i })).not.toBeInTheDocument();
  });

  it('RequireNoAdmin redirige al admin a /admin', () => {
    mockUser('administrador');
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<RequireNoAdmin><span>tienda</span></RequireNoAdmin>} />
          <Route path="/admin" element={<span>panel admin</span>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('panel admin')).toBeInTheDocument();
    expect(screen.queryByText('tienda')).not.toBeInTheDocument();
  });

  it('RequireNoAdmin deja pasar al cliente', () => {
    mockUser('cliente');
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<RequireNoAdmin><span>tienda</span></RequireNoAdmin>} />
          <Route path="/admin" element={<span>panel admin</span>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('tienda')).toBeInTheDocument();
  });

  it('RequireCustomer redirige al invitado a /login y al admin a /admin', () => {
    mockUser('cliente', false);
    const { unmount } = render(
      <MemoryRouter initialEntries={['/pedidos']}>
        <Routes>
          <Route path="/pedidos" element={<RequireCustomer><span>mis pedidos</span></RequireCustomer>} />
          <Route path="/login" element={<span>ingreso</span>} />
          <Route path="/admin" element={<span>panel admin</span>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('ingreso')).toBeInTheDocument();
    unmount();

    mockUser('administrador');
    render(
      <MemoryRouter initialEntries={['/pedidos']}>
        <Routes>
          <Route path="/pedidos" element={<RequireCustomer><span>mis pedidos</span></RequireCustomer>} />
          <Route path="/login" element={<span>ingreso</span>} />
          <Route path="/admin" element={<span>panel admin</span>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('panel admin')).toBeInTheDocument();
    expect(screen.queryByText('mis pedidos')).not.toBeInTheDocument();
  });

  it('RequireCustomer deja pasar al cliente autenticado', () => {
    mockUser('cliente');
    render(
      <MemoryRouter initialEntries={['/pedidos']}>
        <Routes>
          <Route path="/pedidos" element={<RequireCustomer><span>mis pedidos</span></RequireCustomer>} />
          <Route path="/login" element={<span>ingreso</span>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('mis pedidos')).toBeInTheDocument();
  });

});

