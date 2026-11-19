import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CartPage from '../pages/CartPage';
import { CartProvider } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import SignInPage from '../pages/SignInPage';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

function renderCartPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <MemoryRouter initialEntries={['/carrito']}>
          <Routes>
            <Route path="/carrito" element={<CartPage />} />
            <Route path="/login" element={<SignInPage/>} />
          </Routes>
        </MemoryRouter>
      </CartProvider>
    </QueryClientProvider>
  );
}

describe('CartPage auth guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('redirige a /login cuando el usuario no está autenticado', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    });

    renderCartPage();

    expect(screen.getByRole('button', {name:/ingresar/i})).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /tu carrito/i })).not.toBeInTheDocument();
  });

  it('muestra el carrito si el usuario esta autenticado', () => {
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

    renderCartPage();

    expect(screen.getByRole('heading', {name: /tu carrito/i})).toBeInTheDocument();
    expect(screen.getByRole('heading', {name: /tu carrito/i})).toBeVisible();
  });

  it('permite dejar una observación opcional del pedido de hasta 250 caracteres', () => {
    localStorage.setItem('chegusan_cart', JSON.stringify([
      {
        product: {
          id: 'p1',
          categoryId: 'c1',
          name: 'Pizza',
          description: null,
          price: 6000,
          imageUrl: '',
          stock: 10,
          isAvailable: true,
          isFeatured: false,
          createdAt: '',
          updatedAt: '',
        },
        quantity: 1,
        options: [],
        lineId: 'p1',
      },
    ]));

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

    renderCartPage();

    const textarea = screen.getByLabelText(/observaciones del pedido/i);
    expect(textarea).toHaveAttribute('maxLength', '250');
    expect(screen.getByText('0/250')).toBeInTheDocument();
  });
});

