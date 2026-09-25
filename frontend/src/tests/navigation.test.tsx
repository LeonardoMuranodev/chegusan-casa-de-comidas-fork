import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Header from '../components/Header';
import HomePage from '../pages/HomePage';
import CatalogoPage from '../pages/CatalogoPage';
import AboutPage from '../pages/AboutPage';
import SignInPage from '../pages/SignInPage';
import { CartProvider } from '../context/CartContext';
import { ModalProvider } from '../context/ModalContext';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/AuthContext')>();
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/api')>();
  return {
    ...actual,
    api: {
      get: vi.fn((url: string) => {
        if (url === '/products' || url.startsWith('/products')) {
          return Promise.resolve({
            data: {
              data: [
                {
                  id: 'p1',
                  categoryId: 'c1',
                  name: 'Burger Test',
                  description: 'Test burger',
                  price: 1000,
                  imageUrl: null,
                  isAvailable: true,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  category: { id: 'c1', name: 'Burgers', imageUrl: null },
                },
              ],
              pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
            },
          });
        }
        return Promise.reject(new Error(`Unhandled GET ${url}`));
      }),
      post: vi.fn(() => Promise.reject(new Error('Unexpected POST in navigation test'))),
    },
  };
});

let currentPath = '/';

function LocationSpy() {
  const location = useLocation();
  currentPath = location.pathname;
  return null;
}

function renderRealApp(initialPath = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <ModalProvider>
            <LocationSpy />
            <Header />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/catalogo" element={<CatalogoPage />} />
              <Route path="/nosotros" element={<AboutPage />} />
              <Route path="/login" element={<SignInPage />} />
            </Routes>
          </ModalProvider>
        </MemoryRouter>
      </CartProvider>
    </QueryClientProvider>
  );
}

function mockGuest() {
  vi.mocked(useAuth).mockReturnValue({
    user: null,
    isAuthenticated: false,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    updateUser: vi.fn(),
  });
}

describe('navegación real con páginas reales', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    currentPath = '/';
    mockGuest();
  });

  it('Menú del navbar lleva a /catalogo y muestra el menú real', async () => {
    const user = userEvent.setup();
    renderRealApp('/');

    const nav = screen.getByRole('navigation', { name: /principal/i });
    await user.click(within(nav).getByRole('link', { name: /menú/i }));

    expect(await screen.findByRole('heading', { name: /^menú$/i })).toBeInTheDocument();
    expect(await screen.findByText('Burger Test')).toBeInTheDocument();
    expect(currentPath).toBe('/catalogo');
  });

  it('Nosotros del navbar lleva a /nosotros y muestra la página real', async () => {
    const user = userEvent.setup();
    renderRealApp('/');

    const nav = screen.getByRole('navigation', { name: /principal/i });
    await user.click(within(nav).getByRole('link', { name: /nosotros/i }));

    expect(await screen.findByText(/pero mejor\./i)).toBeInTheDocument();
    expect(currentPath).toBe('/nosotros');
  });

  it('Ingresar del navbar lleva a /login y muestra el formulario real', async () => {
    const user = userEvent.setup();
    renderRealApp('/');

    await user.click(screen.getByRole('link', { name: /ingresar/i }));

    expect(await screen.findByText(/email \*/i)).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /ingresar/i })).toBeInTheDocument();
    expect(currentPath).toBe('/login');
  });
});


